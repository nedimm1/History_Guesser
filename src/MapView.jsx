import { useEffect, useMemo, useRef, useState } from 'react'
import polylabel from 'polylabel'
import { geoArea, geoContains, geoMercator, geoPath, geoGraticule10 } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import { parentsOf, shade } from './breakaways'
import land50Url from 'world-atlas/land-50m.json?url'
import { ownerOf, assignColors, displayName } from './owners'
import { chunkStart, FLAGS_FROM } from './chunks'
import { monthIndex, rowStart, rowEnd } from './dates'
import { citiesIn } from './cities'

const W = 960
const H = 540
const MAX_ZOOM = 24 // deep enough to read the smallest states (the Holy Roman Empire's, say)
// Natural Earth 1:50m coastlines: real-looking shores; polities are clipped to them. Fetched (once)
// rather than bundled: as JavaScript it would be most of the app's code, parsed before anything shows.
let landShape
const loadLand = () =>
  (landShape ??= fetch(land50Url).then((r) => r.json()).then((topo) => feature(topo, topo.objects.land)))
const GRATICULE = geoGraticule10()
// Flat world view: Mercator from 56°S to 79°N fills a 16:9 frame exactly (Antarctica and the far Arctic are cropped).
const WORLD_BBOX = [-180, -56, 180, 79]
// How zoomed in a view is compared with the whole-world map, at which each rank of city appears.
const WORLD_SCALE = geoMercator().fitExtent([[0, 0], [W, H]], { type: 'MultiPoint', coordinates: [[-180, -56], [180, 79]] }).scale()
const CITY_ZOOM = { 1: 1, 2: 2, 3: 4.5 }
const CITY_PX = { 1: 10, 2: 9, 3: 8.5 } // on-screen font size
const CONTROLS = [50, 110] // map units the zoom buttons take from the bottom-right corner

const corners = ([w, s, e, n]) => ({
  type: 'MultiPoint',
  coordinates: [[w, s], [e, s], [e, n], [w, n]],
})

// d3-geo wants clockwise exterior rings. Flip any polygon that covers more than half the globe.
const rewind = (poly) =>
  geoArea({ type: 'Polygon', coordinates: poly }) > 2 * Math.PI ? poly.map((r) => [...r].reverse()) : poly

function fixWinding(f) {
  const g = f.geometry
  if (g.type === 'Polygon') g.coordinates = rewind(g.coordinates)
  else if (g.type === 'MultiPolygon') g.coordinates = g.coordinates.map(rewind)
  return f
}

// Clamp one axis so the map keeps filling the viewport; if it's smaller than the viewport, centre it.
function clampAxis(t, lo, hi, k, size) {
  const min = size - hi * k
  const max = -lo * k
  return min > max ? (min + max) / 2 : Math.min(max, Math.max(min, t))
}

// Keep the view on the map: you can zoom in and pan around, but never off it.
function clampView({ k, x, y }, [[x0, y0], [x1, y1]]) {
  k = Math.min(MAX_ZOOM, Math.max(1, k))
  return { k, x: clampAxis(x, x0, x1, k, W), y: clampAxis(y, y0, y1, k, H) }
}

const overlaps = (box, boxes) => boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])

function zoomAt(v, k, [cx, cy], bounds) {
  k = Math.min(MAX_ZOOM, Math.max(1, k))
  return clampView({ k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k }, bounds)
}

// Sutherland–Hodgman: clip a ring (screen coords) to an axis-aligned rectangle.
function clipToRect(ring, [[x0, y0], [x1, y1]]) {
  const edges = [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]],
    [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]],
    [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]],
  ]
  let out = ring
  for (const [inside, cross] of edges) {
    const input = out
    out = []
    for (let i = 0; i < input.length; i++) {
      const cur = input[i]
      const prev = input[(i + input.length - 1) % input.length]
      if (inside(cur)) {
        if (!inside(prev)) out.push(cross(prev, cur))
        out.push(cur)
      } else if (inside(prev)) out.push(cross(prev, cur))
    }
    if (!out.length) break
  }
  return out
}

const MIN_PIECE_AREA = 20 // map units²: smaller extra pieces (islands, exclaves) don't get their own label

// Where to put a polity's name: for its largest piece, and any other sizeable piece (Greenland as
// well as Denmark), the point deepest inside it. Not the centroid, which can land in the sea for
// crescent-shaped or scattered empires. Returns [{ point, area }] in map coordinates.
// Only the part inside `frame` ([[x0, y0], [x1, y1]], the playable area) counts, so a label is
// never placed off-screen (the Russian Empire's sits in European Russia on the Europe map).
function labelPoints(f, proj, frame) {
  const g = f.geometry
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []
  const pieces = []
  for (const poly of polys) {
    const rings = poly
      .map((ring) => clipToRect(ring.map((p) => proj(p)).filter((p) => p && Number.isFinite(p[0])), frame))
      .filter((r, i) => i === 0 || r.length >= 3)
    if (rings[0].length < 3) continue
    let a = 0
    const r = rings[0]
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1])
    pieces.push({ area: Math.abs(a) / 2, rings })
  }
  pieces.sort((a, b) => b.area - a.area)
  return pieces
    .filter((p, i) => i === 0 || p.area >= MIN_PIECE_AREA)
    .map(({ area, rings }) => ({ area, point: polylabel(rings, 0.5) }))
    .filter(({ point }) => Number.isFinite(point[0]))
}

// Border data comes in chunks (see src/chunks.js); each holds every territory alive at some point
// in its span, with the months it existed (src/dates.js). A month's map is the rows whose span
// contains it; a year without a month is shown as at its end.
const chunkCache = new Map()
function loadChunk(start) {
  if (!chunkCache.has(start)) {
    chunkCache.set(
      start,
      fetch(`${import.meta.env.BASE_URL}data/${start}.json`).then((r) => r.json()),
    )
  }
  return chunkCache.get(start)
}

// Which territories border each other, for picking neighbour colours that differ: two count as
// neighbours when their outlines pass through the same 1° grid cell. (Shared arcs alone miss many
// pairs, since neighbouring territories in the data are often traced separately.)
function nearbyTerritories(features) {
  const cells = new Map()
  features.forEach((f, i) => {
    const g = f.geometry
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates
    for (const poly of polys)
      for (const ring of poly)
        for (const [lon, lat] of ring) {
          const key = `${Math.floor(lon)},${Math.floor(lat)}`
          if (!cells.has(key)) cells.set(key, new Set())
          cells.get(key).add(i)
        }
  })
  const near = features.map(() => new Set())
  for (const ids of cells.values()) {
    if (ids.size < 2) continue
    for (const a of ids) for (const b of ids) if (a !== b) near[a].add(b)
  }
  return near.map((s) => [...s])
}

// Flags (built by scripts/build-flags.mjs): { flags: { id: aspect }, names: { name: [[from, to, id]] } }.
let flagIndex = null
function loadFlags() {
  flagIndex ??= fetch(`${import.meta.env.BASE_URL}flags/index.json`)
    .then((r) => (r.ok ? r.json() : { flags: {}, names: {} }))
    .catch(() => ({ flags: {}, names: {} }))
  return flagIndex
}

// The flag a territory flies in a year: { href, aspect } or null.
function flagOf(index, name, year) {
  if (!index || year < FLAGS_FROM) return null
  const id = index.names[name]?.find(([a, b]) => a <= year && year <= b)?.[2]
  return id ? { href: `${import.meta.env.BASE_URL}flags/${id}.png`, aspect: Math.min(2, Math.max(1, index.flags[id])) } : null
}

const mapCache = new Map()
async function loadMap(year, month) {
  const t = monthIndex(year, month ?? 12)
  if (!mapCache.has(t)) {
    mapCache.set(
      t,
      loadChunk(chunkStart(year)).then((topo) => {
        const alive = {
          type: 'GeometryCollection',
          geometries: topo.objects.borders.geometries.filter(
            (g) => g.type && rowStart(g.properties) <= t && t <= rowEnd(g.properties),
          ),
        }
        const features = feature(topo, alive).features.map(fixWinding)
        // Breakaway regions (src/breakaways.js) and the country each is drawn inside.
        const neighbours = nearbyTerritories(features)
        const parents = parentsOf(alive.geometries.map((g) => (g.properties.Name || '').trim()), neighbours)
        const index = new Map(alive.geometries.map((g, i) => [g, i]))
        const country = (g) => (parents[index.get(g)] >= 0 ? parents[index.get(g)] : index.get(g))
        return {
          features,
          parents,
          neighbours,
          // Only lines shared by two territories: the shores come from the real coastline instead.
          // Not between a breakaway region and its own country: that line is the region's dotted outline.
          borders: mesh(topo, alive, (a, b) => a !== b && country(a) !== country(b)),
        }
      }),
    )
  }
  return mapCache.get(t)
}

// For a month bonus round: the stretch of months around `month` in which the world map looks the same, as { from, to } month
// indexes, so any month in it counts as right. null when it looks the same all year: then there's
// nothing to read the month from, and the round has no month bonus. The map changes where a row
// starts or ends, unless the same territory with the same outline carries on the next month (the
// data splits rows at months for reasons that don't show).
const MIN_CHANGE_KM2 = 5000
export async function monthSpan(year, month) {
  const topo = await loadChunk(chunkStart(year))
  const t = monthIndex(year, month)
  const [lo, hi] = [monthIndex(year - 1, 1), monthIndex(year + 1, 12)]
  const rows = topo.objects.borders.geometries.filter((g) => g.type)
  // A change shows when a territory appears, goes or is renamed, or when the land a territory
  // holds grows or shrinks by more than MIN_CHANGE_KM2 (not a coastline re-cut or an islet).
  const name = (g) => `${g.properties.Name}|${g.properties.MemberOf ?? ''}`
  const km2 = (g) => {
    let a = geoArea(feature(topo, g))
    if (a > 2 * Math.PI) a = 4 * Math.PI - a
    return a * 6371 ** 2
  }
  const shows = (before, after) => {
    const total = (list) => list.reduce((m, g) => m.set(name(g), (m.get(name(g)) ?? 0) + km2(g)), new Map())
    const [a, b] = [total(before), total(after)]
    if (a.size !== b.size || [...a.keys()].some((k) => !b.has(k))) return true
    return [...a].some(([k, v]) => Math.abs(v - b.get(k)) > MIN_CHANGE_KM2)
  }
  // Months c in (lo, hi] where the map changes: the rows ending at c - 1 differ from those starting at c.
  const ending = new Map()
  const starting = new Map()
  for (const g of rows) {
    const [a, b] = [rowStart(g.properties), rowEnd(g.properties) + 1]
    if (a > lo && a <= hi) (starting.get(a) ?? starting.set(a, []).get(a)).push(g)
    if (b > lo && b <= hi) (ending.get(b) ?? ending.set(b, []).get(b)).push(g)
  }
  const changes = [...new Set([...ending.keys(), ...starting.keys()])].filter((c) => {
    const [before, after] = [ending.get(c) ?? [], starting.get(c) ?? []]
    return (before.length || after.length) && shows(before, after)
  })
  const from = Math.max(lo, ...changes.filter((c) => c <= t))
  const to = Math.min(hi, ...changes.filter((c) => c > t).map((c) => c - 1))
  return from <= monthIndex(year, 1) && to >= monthIndex(year, 12) ? null : { from, to }
}

export function preloadYear(year, month) {
  loadMap(year, month)
  loadLand()
}

// A five-pointed star centred on (x, y), r to the tips: how capitals are marked.
function starPoints(x, y, r) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const d = i % 2 ? r * 0.45 : r
    pts.push(`${x + d * Math.cos(a)},${y + d * Math.sin(a)}`)
  }
  return pts.join(' ')
}

// month: 1–12, or null/undefined for a year's map (as at its end).
export default function MapView({ year, month }) {
  const [data, setData] = useState(null)
  const features = data?.features
  const [view, setView] = useState({ k: 1, x: 0, y: 0 })
  const [hover, setHover] = useState(null)
  const [flags, setFlags] = useState(null)
  const [land, setLand] = useState(null)
  const drag = useRef(null)
  const svgRef = useRef(null)

  useEffect(() => {
    let alive = true
    setData(null)
    setView({ k: 1, x: 0, y: 0 })
    Promise.all([loadMap(year, month), loadLand()]).then(([d, l]) => {
      if (!alive) return
      setLand(l)
      setData(d)
    })
    return () => {
      alive = false
    }
  }, [year, month])

  useEffect(() => {
    let alive = true
    loadFlags().then((f) => alive && setFlags(f))
    return () => {
      alive = false
    }
  }, [])


  const path = useMemo(() => {
    // Mercator keeps the map flat and rectangular: parallels are straight.
    return geoPath(geoMercator().fitExtent([[0, 0], [W, H]], corners(WORLD_BBOX)))
  }, [])

  const landPath = useMemo(() => (land ? path(land) : ''), [path, land])
  const bounds = useMemo(() => path.bounds(corners(WORLD_BBOX)), [path])

  const shapes = useMemo(() => {
    if (!features) return []
    const proj = path.projection()
    // The playable area, kept inside the viewport.
    const frame = [
      [Math.max(0, bounds[0][0]), Math.max(0, bounds[0][1])],
      [Math.min(W, bounds[1][0]), Math.min(H, bounds[1][1])],
    ]
    // A breakaway region takes its country's colour, a shade darker.
    const parents = data.parents
    const colors = assignColors(features.map((f, i) => ownerOf(features[parents[i] >= 0 ? parents[i] : i].properties)), data.neighbours)
    return features.map((f, i) => {
      const name = (f.properties.Name || '').trim()
      return {
        id: i,
        name,
        label: displayName(name),
        d: path(f),
        fill: parents[i] >= 0 ? shade(colors[i]) : colors[i],
        within: parents[i] >= 0 ? (features[parents[i]].properties.Name || '').trim() : null,
        flag: parents[i] >= 0 ? null : flagOf(flags, name, year),
        // The check that the point is really inside f catches shapes that wrap across the date line.
        anchors: labelPoints(f, proj, frame).filter((a) => { const geo = proj.invert(a.point); return !!geo && geoContains(f, geo) }),
      }
    })
  }, [features, data, path, bounds, flags, year])

  // Cities of this year, in map coordinates.
  const cities = useMemo(() => {
    const proj = path.projection()
    return citiesIn(year)
      .map((c) => ({ ...c, point: proj([c.lon, c.lat]) }))
      .filter(({ point: p }) => p && p[0] >= bounds[0][0] && p[0] <= bounds[1][0] && p[1] >= bounds[0][1] && p[1] <= bounds[1][1])
  }, [year, path, bounds])
  const zoom = (path.projection().scale() / WORLD_SCALE) * view.k

  // Every territory gets a label, biggest first. Labels that would overlap a bigger one at the
  // current zoom wait until you zoom in; hovering always shows the name.
  const labels = useMemo(() => {
    const candidates = shapes
      .flatMap((s) => s.anchors.map((a, j) => ({ key: `${s.id}-${j}`, text: s.label, flag: s.flag, within: s.within, ...a })))
      .sort((a, b) => b.area - a.area)
    const placed = []
    const byText = new Map() // where each name is already shown, so repeats stay well apart
    const out = []
    const apart = 160 / view.k
    for (const c of candidates) {
      const [x, y] = c.point
      const seen = byText.get(c.text) || []
      if (seen.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < apart)) continue
      const px = Math.min(15, Math.max(7, 5 + (Math.sqrt(c.area) * view.k) / 14)) // on-screen font size
      const size = px / view.k
      const textW = c.text.length * size * 0.5 + size * 0.4
      // A flag sits left of the name; the pair is centred on the label point.
      const flagH = size * 0.8
      const flagW = c.flag ? flagH * c.flag.aspect : 0
      const gap = c.flag ? size * 0.3 : 0
      const w = textW + flagW + gap
      const h = size * 1.15
      const box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
      if (overlaps(box, placed)) continue
      placed.push(box)
      byText.set(c.text, [...seen, [x, y]])
      out.push({
        ...c,
        size,
        textX: x + (flagW + gap) / 2,
        flagBox: c.flag && { x: x - w / 2, y: y - flagH / 2 - size * 0.05, w: flagW, h: flagH },
      })
    }

    // Then the cities, most important first, wherever they don't cover a country's name: the name
    // goes right of the dot, else left, above or below, whichever fits on the visible map.
    const visible = [-view.x / view.k, -view.y / view.k, (W - view.x) / view.k, (H - view.y) / view.k]
    // The zoom buttons cover the bottom-right corner.
    const toMap = (sx, sy) => [(sx - view.x) / view.k, (sy - view.y) / view.k]
    placed.push([...toMap(W - CONTROLS[0], H - CONTROLS[1]), ...toMap(W, H)])
    const shown = []
    for (const c of [...cities].sort((a, b) => a.rank - b.rank)) {
      if (zoom < CITY_ZOOM[c.rank]) continue
      const size = CITY_PX[c.rank] / view.k
      const r = (c.capital ? 3.6 : c.rank === 1 ? 2.4 : 1.9) / view.k
      const [x, y] = c.point
      const tw = c.name.length * size * (c.rank === 1 ? 0.62 : 0.58)
      const pad = r + size * 0.35
      const h = size * 0.6
      const spots = [
        { anchor: 'start', tx: x + pad, ty: y, box: [x - r, y - h, x + pad + tw, y + h] },
        { anchor: 'end', tx: x - pad, ty: y, box: [x - pad - tw, y - h, x + r, y + h] },
        { anchor: 'middle', tx: x, ty: y - pad - h, box: [x - tw / 2, y - pad - 2 * h, x + tw / 2, y + r] },
        { anchor: 'middle', tx: x, ty: y + pad + h, box: [x - tw / 2, y - r, x + tw / 2, y + pad + 2 * h] },
      ]
      const inView = ([x0, y0, x1, y1]) => x0 >= visible[0] && x1 <= visible[2] && y0 >= visible[1] && y1 <= visible[3]
      const spot = spots.find((p) => inView(p.box) && !overlaps(p.box, placed))
      if (!spot) continue
      placed.push(spot.box)
      shown.push({ ...c, size, r, ...spot })
    }
    return { countries: out, cities: shown }
  }, [shapes, cities, view, zoom])

  // --- pan & zoom ---
  function toSvg(e) {
    const r = svgRef.current.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]
  }
  function onWheel(e) {
    const [mx, my] = toSvg(e)
    setView((v) => zoomAt(v, v.k * (e.deltaY < 0 ? 1.2 : 1 / 1.2), [mx, my], bounds))
  }
  useEffect(() => {
    const el = svgRef.current
    const stop = (e) => e.preventDefault()
    el.addEventListener('wheel', stop, { passive: false })
    return () => el.removeEventListener('wheel', stop)
  }, [])
  function onPointerDown(e) {
    drag.current = { start: toSvg(e), view }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onPointerMove(e) {
    if (!drag.current) return
    const [x, y] = toSvg(e)
    const { start, view: v0 } = drag.current
    setView(clampView({ ...v0, x: v0.x + x - start[0], y: v0.y + y - start[1] }, bounds))
  }
  const endDrag = () => (drag.current = null)

  return (
    <div className="map-wrap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="map"
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={() => {
          endDrag()
          setHover(null)
        }}
      >
        <defs>
          <clipPath id="land-clip">
            <path d={landPath} />
          </clipPath>
          <filter id="paper">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
            <feColorMatrix in="n" type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.06" />
            </feComponentTransfer>
            <feBlend in="SourceGraphic" mode="multiply" />
          </filter>
        </defs>
        <rect width={W} height={H} className="ocean" />
        <g transform={`translate(${view.x},${view.y}) scale(${view.k})`}>
          <path d={path(GRATICULE)} className="graticule" />
          <path d={landPath} className="land" />
          <g clipPath="url(#land-clip)">
          {/* Bleed: the historical shapes don't hug the real coastline exactly, so each polity
              gets a wide stroke in its own colour underneath to fill the gaps up to the shore. */}
          {shapes.map((s) => (
            <path key={`b${s.id}`} d={s.d} fill={s.fill} stroke={s.fill} className="bleed" />
          ))}
          {shapes.map((s) => (
            <path
              key={s.id}
              d={s.d}
              fill={s.fill}
              className={`polity ${hover === s.id ? 'hover' : ''}`}
              onPointerEnter={() => setHover(s.id)}
              onPointerLeave={() => setHover((h) => (h === s.id ? null : h))}
            />
          ))}
          {shapes.filter((s) => s.within).map((s) => (
            <path key={`d${s.id}`} d={s.d} className="breakaway" />
          ))}
          {data && <path d={path(data.borders)} className="borders" />}
          </g>
          <path d={landPath} className="coast" />
          {labels.cities.map((c) => (
            <g key={`c-${c.name}-${c.lon}`} className={`city rank${c.rank}${c.capital ? ' capital' : ''}`}>
              {c.capital ? <polygon points={starPoints(c.point[0], c.point[1], c.r)} /> : <circle cx={c.point[0]} cy={c.point[1]} r={c.r} />}
              <text x={c.tx} y={c.ty} textAnchor={c.anchor} style={{ fontSize: c.size, strokeWidth: c.size * 0.25 }}>
                {c.name}
              </text>
            </g>
          ))}
          {labels.countries.map((s) => (
            <g key={s.key}>
              {s.flagBox && (
                <>
                  <image href={s.flag.href} x={s.flagBox.x} y={s.flagBox.y} width={s.flagBox.w} height={s.flagBox.h} preserveAspectRatio="none" />
                  <rect x={s.flagBox.x} y={s.flagBox.y} width={s.flagBox.w} height={s.flagBox.h} className="flag-edge" />
                </>
              )}
              <text x={s.textX} y={s.point[1]} className={s.within ? 'label within' : 'label'} style={{ fontSize: s.size, strokeWidth: s.size * 0.22 }}>
                {s.text}
              </text>
            </g>
          ))}
        </g>
        <rect width={W} height={H} filter="url(#paper)" fill="transparent" pointerEvents="none" />
      </svg>
      {!features && <div className="map-loading">Unrolling the map…</div>}
      {hover !== null && shapes[hover]?.name && (
        <div className="tooltip">
          {shapes[hover].flag && <img src={shapes[hover].flag.href} alt="" className="tooltip-flag" />}
          {shapes[hover].name}
          {shapes[hover].within && <span className="tooltip-note"> · disputed, drawn within {shapes[hover].within}</span>}
        </div>
      )}
      <div className="map-controls">
        <button onClick={() => setView((v) => zoomAt(v, v.k * 1.5, [W / 2, H / 2], bounds))}>+</button>
        <button onClick={() => setView((v) => zoomAt(v, v.k / 1.5, [W / 2, H / 2], bounds))}>−</button>
        <button onClick={() => setView({ k: 1, x: 0, y: 0 })}>⟲</button>
      </div>
    </div>
  )
}
