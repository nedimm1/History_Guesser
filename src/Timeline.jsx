import { useRef } from 'react'

// scale: the period's timeline (timelineFor in src/game.js): its values are years, or month indexes
// in the world wars. actualLabel: how to write the answer ("November 1995"); defaults to its value.
export default function Timeline({ scale, guess, onChange, actual, actualLabel, locked }) {
  const ref = useRef(null)
  const { min, max, toPos, fromPos, format, ticks, step, bigStep } = scale

  function setFromEvent(e) {
    if (locked) return
    const r = ref.current.getBoundingClientRect()
    onChange(fromPos((e.clientX - r.left) / r.width))
  }

  function onKey(e) {
    if (locked) return
    const by = e.shiftKey ? bigStep : step
    if (e.key === 'ArrowLeft') onChange(Math.max(min, guess - by))
    if (e.key === 'ArrowRight') onChange(Math.min(max, guess + by))
  }

  const pct = (v) => `${toPos(v) * 100}%`

  return (
    <div className="timeline">
      <div
        ref={ref}
        className={`track ${locked ? 'locked' : ''}`}
        tabIndex={0}
        role="slider"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={guess}
        aria-valuetext={format(guess)}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          setFromEvent(e)
        }}
        onPointerMove={(e) => e.buttons & 1 && setFromEvent(e)}
      >
        <div className="rail" />
        {ticks.map((t) => (
          <div key={t.v} className="tick" style={{ left: pct(t.v) }}>
            <span>{t.label}</span>
          </div>
        ))}
        {actual !== undefined && (
          <>
            <div
              className="gap"
              style={{
                left: pct(Math.min(guess, actual)),
                width: `calc(${pct(Math.max(guess, actual))} - ${pct(Math.min(guess, actual))})`,
              }}
            />
            <div className="marker actual" style={{ left: pct(actual) }}>
              <span>{actualLabel ?? format(actual)}</span>
            </div>
          </>
        )}
        <div className="marker guess" style={{ left: pct(guess) }}>
          <span>{format(guess)}</span>
        </div>
      </div>
    </div>
  )
}
