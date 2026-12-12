import { MIN_YEAR, MAX_YEAR } from './chunks'
import { MONTHS_FROM, MONTH_NAMES, monthIndex, yearOf, monthOf } from './dates'

export { MIN_YEAR, MAX_YEAR, MONTHS_FROM, MONTH_NAMES }
export const ROUNDS = 5
export const MAX_POINTS = 5000

// [west, south, east, north] in degrees. minYear: the earliest round for that region (the
// Americas have few states in the data before the Aztec and Inca empires).
export const REGIONS = {
  world: { label: 'Whole World', bbox: null, minYear: MIN_YEAR },
  europe: { label: 'Europe & Mediterranean', bbox: [-12, 25, 50, 62], minYear: MIN_YEAR },
  mideast: { label: 'Africa & Middle East', bbox: [-20, -36, 65, 42], minYear: MIN_YEAR },
  asia: { label: 'Asia', bbox: [45, -10, 150, 58], minYear: MIN_YEAR },
  americas: { label: 'The Americas', bbox: [-170, -56, -30, 72], minYear: 1400 },
}

// Any year can come up, but recent history is favoured: about 72% of rounds are from
// 1800 on (19th–21st centuries), 14% from 1500–1799, and 14% from before 1500. The
// weights are set above those shares because MIN_GAP rejects more draws in the crowded
// recent era. A region whose minYear cuts into an era gets that era's weight scaled down
// by the share it keeps.
const ERAS = [
  { from: 1800, to: MAX_YEAR, weight: 0.78 },
  { from: 1500, to: 1799, weight: 0.11 },
  { from: MIN_YEAR, to: 1499, weight: 0.11 },
]
const MIN_GAP = 20 // rounds in one game are at least this many years apart

const randomInt = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1))

function erasFrom(lo) {
  return ERAS.filter((e) => e.to >= lo).map((e) => {
    const from = Math.max(e.from, lo)
    return { from, to: e.to, weight: (e.weight * (e.to - from + 1)) / (e.to - e.from + 1) }
  })
}

function randomYear(eras) {
  let r = Math.random() * eras.reduce((s, e) => s + e.weight, 0)
  for (const e of eras) {
    if ((r -= e.weight) < 0) return randomInt(e.from, e.to)
  }
  const last = eras[eras.length - 1]
  return randomInt(last.from, last.to)
}

// Draws n rounds for a game, in the order they'll be played: { year, month }, with month 1–12
// from MONTHS_FROM on and null before (the data only knows years there).
export function pickRounds(regionKey, n = ROUNDS) {
  const eras = erasFrom(REGIONS[regionKey].minYear)
  const picked = []
  for (let tries = 0; picked.length < n && tries < 1000; tries++) {
    const year = randomYear(eras)
    if (picked.every((p) => Math.abs(p.year - year) >= MIN_GAP)) {
      picked.push({ year, month: year >= MONTHS_FROM ? randomInt(1, 12) : null })
    }
  }
  return picked
}

export function formatYear(y) {
  y = Math.round(y)
  if (y < 0) return `${-y} BC`
  return `AD ${y}`
}

// { year: 1995, month: 11 } → "November 1995"; without a month, "AD 1995".
export function formatDate({ year, month }) {
  return month ? `${MONTH_NAMES[month - 1]} ${year}` : formatYear(year)
}

// How far off a guess's year is: '3 years off', or 'spot on'.
export function offBy(guess, actual) {
  const y = Math.abs(guess.year - actual.year)
  return y === 0 ? 'spot on' : `${y} year${y > 1 ? 's' : ''} off`
}

// The further back in time, the more forgiving the scoring.
export function tolerance(actual) {
  const age = 2026 - actual
  return Math.max(25, age * 0.15)
}

// Month bonus rounds: from MONTHS_FROM on, a round whose year saw the borders change (in the
// region played) has a month bonus on top of the year's points, for those who can read the month
// off the map. actual.span ({ from, to } month indexes, from MapView's monthSpan) is the stretch of
// months showing the same map: any month in it is spot on, and the bonus shrinks with the months
// outside it. Skipping the month costs nothing.
export const MONTH_POINTS = 500
const monthPoints = (monthsOff) => (monthsOff === 0 ? MONTH_POINTS : monthsOff === 1 ? 300 : monthsOff <= 3 ? 150 : 0)

// How many months a guess lies outside the span showing the round's map.
export function monthsOutside(guess, span) {
  const g = monthIndex(guess.year, guess.month)
  return g < span.from ? span.from - g : g > span.to ? g - span.to : 0
}

// "March – July 1947", "December 1946 – February 1947", "March 1947".
export function formatSpan({ from, to }) {
  const [a, b] = [{ year: yearOf(from), month: monthOf(from) }, { year: yearOf(to), month: monthOf(to) }]
  if (from === to) return formatDate(a)
  return a.year === b.year ? `${MONTH_NAMES[a.month - 1]} – ${formatDate(b)}` : `${formatDate(a)} – ${formatDate(b)}`
}

// guess is { year, month } (month null if not guessed), actual { year, month, span }.
// Returns { points, yearPoints, monthPoints }.
export function scoreGuess(guess, actual) {
  const diff = Math.abs(guess.year - actual.year)
  const yearPoints = Math.round(diff <= 2 ? MAX_POINTS : MAX_POINTS * Math.exp(-diff / tolerance(actual.year)))
  const bonus = actual.span && guess.month ? monthPoints(monthsOutside(guess, actual.span)) : 0
  return { points: yearPoints + bonus, yearPoints, monthPoints: bonus }
}

// Non-linear timeline: modern centuries get more slider space than ancient ones.
const ANCHORS = [
  [0, MIN_YEAR],
  [0.25, 500],
  [0.45, 1000],
  [0.65, 1500],
  [0.8, 1800],
  [0.9, 1900],
  [1, MAX_YEAR],
]

export function posToYear(t) {
  t = Math.min(1, Math.max(0, t))
  for (let i = 1; i < ANCHORS.length; i++) {
    const [t1, y1] = ANCHORS[i]
    const [t0, y0] = ANCHORS[i - 1]
    if (t <= t1) return Math.round(y0 + ((t - t0) / (t1 - t0)) * (y1 - y0))
  }
  return MAX_YEAR
}

export function yearToPos(y) {
  y = Math.min(MAX_YEAR, Math.max(MIN_YEAR, y))
  for (let i = 1; i < ANCHORS.length; i++) {
    const [t1, y1] = ANCHORS[i]
    const [t0, y0] = ANCHORS[i - 1]
    if (y <= y1) return t0 + ((y - y0) / (y1 - y0)) * (t1 - t0)
  }
  return 1
}

export const TICKS = [1, 250, 500, 750, 1000, 1250, 1500, 1650, 1800, 1900, 2000]

export function rating(total) {
  const pct = total / (MAX_POINTS * ROUNDS)
  if (pct > 0.9) return 'Master Chronicler'
  if (pct > 0.75) return 'Royal Historian'
  if (pct > 0.55) return 'Learned Scholar'
  if (pct > 0.35) return 'Curious Traveller'
  return 'Lost in Time'
}
