import { useEffect, useState } from 'react'
import MapView, { preloadYear, monthSpan } from './MapView'
import Timeline from './Timeline'
import {
  REGIONS, ROUNDS, MAX_POINTS, MIN_YEAR, MAX_YEAR, MONTHS_FROM, MONTH_NAMES, MONTH_POINTS,
  pickRounds, scoreGuess, formatYear, formatDate, formatSpan, offBy, rating,
} from './game'

export default function App() {
  const [phase, setPhase] = useState('menu') // menu | guessing | reveal | summary
  const [region, setRegion] = useState('world')
  const [rounds, setRounds] = useState([]) // [{ year, month, span }]: span set for month bonus rounds
  const [round, setRound] = useState(0)
  const [guess, setGuess] = useState(1000)
  const [guessMonth, setGuessMonth] = useState(null)
  const [results, setResults] = useState([])

  const actual = rounds[round]
  const total = results.reduce((s, r) => s + r.points, 0)

  useEffect(() => {
    const n = rounds[round + 1]
    if (n) preloadYear(n.year, n.month)
  }, [rounds, round])

  function start(regionKey) {
    const rs = pickRounds(regionKey)
    // Dev only: ?year=1815 (or ?year=1991-12) makes the first round that date, for checking a map.
    const forced = import.meta.env.DEV && new URLSearchParams(location.search).get('year')?.match(/^(\d{1,4})(?:-(\d{1,2}))?$/)
    if (forced) {
      const year = +forced[1]
      rs[0] = { year, month: year >= MONTHS_FROM ? +forced[2] || 1 : null }
    }
    rs.forEach((r, i) => i < 2 && preloadYear(r.year, r.month))
    setRegion(regionKey)
    setRounds(rs)
    // Which rounds have a month bonus: those whose map changes during the year (see monthSpan).
    Promise.all(rs.map((r) => (r.month ? monthSpan(r.year, r.month, REGIONS[regionKey].bbox).catch(() => null) : null)))
      .then((spans) => setRounds((cur) => (cur === rs ? rs.map((r, i) => ({ ...r, span: spans[i] })) : cur)))
    setRound(0)
    setResults([])
    setGuess(1000)
    setGuessMonth(null)
    setPhase('guessing')
  }

  function submit() {
    const g = { year: guess, month: actual.span ? guessMonth : null }
    const { points, monthPoints } = scoreGuess(g, actual)
    setResults((r) => [...r, { actual, guess: g, points, monthPoints }])
    setPhase('reveal')
  }

  function next() {
    if (round + 1 >= ROUNDS) return setPhase('summary')
    setRound(round + 1)
    setGuess(1000)
    setGuessMonth(null)
    setPhase('guessing')
  }

  if (phase === 'menu') {
    return (
      <div className="menu">
        <h1>History Guesser</h1>
        <p className="tagline">
          You're shown the borders of the world at some moment in the past.
          <br />Read the empires, kingdoms and tribes, then guess the year.
        </p>
        <div className="region-grid">
          {Object.entries(REGIONS).map(([key, r]) => (
            <button key={key} className="region-btn" onClick={() => start(key)}>
              {r.label}
            </button>
          ))}
        </div>
        <p className="fine">
          {ROUNDS} rounds · up to {MAX_POINTS.toLocaleString()} points each · AD {MIN_YEAR} – {MAX_YEAR}
          <br />From {MONTHS_FROM} on, some rounds have a month bonus: when the borders changed during
          that year, guess the month for up to +{MONTH_POINTS}.
        </p>
        <Credits />
        {import.meta.env.DEV && <p className="fine"><a href="?viewer">Map viewer</a> (dev only)</p>}
      </div>
    )
  }

  if (phase === 'summary') {
    return (
      <div className="menu summary">
        <h1>{total.toLocaleString()}</h1>
        <p className="tagline">
          out of {(MAX_POINTS * ROUNDS).toLocaleString()}{results.some((r) => r.actual.span) && ', plus month bonuses'} · <strong>{rating(total)}</strong>
        </p>
        <table className="results">
          <thead>
            <tr><th>#</th><th>Actual</th><th>Your guess</th><th>Off by</th><th>Points</th></tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{shown(r.actual)}</td>
                <td>{formatDate(r.guess)}</td>
                <td>{offBy(r.guess, r.actual).replace(/ off$/, '')}</td>
                <td>{r.points.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="row">
          <button className="primary" onClick={() => start(region)}>Play again</button>
          <button onClick={() => setPhase('menu')}>Change region</button>
        </div>
      </div>
    )
  }

  const last = results[results.length - 1]
  const revealed = phase === 'reveal'

  return (
    <div className="game">
      <header>
        <div className="brand" onClick={() => setPhase('menu')}>History Guesser</div>
        <div className="stats">
          <span>{REGIONS[region].label}</span>
          <span>Round <b>{round + 1}</b>/{ROUNDS}</span>
          <span>Score <b>{total.toLocaleString()}</b></span>
        </div>
      </header>

      <MapView year={actual.year} month={actual.month} region={region} bbox={REGIONS[region].bbox} />

      <section className="panel">
        <Timeline
          guess={guess}
          onChange={setGuess}
          actual={revealed ? actual.year : undefined}
          actualLabel={revealed ? formatDate(actual) : undefined}
          locked={revealed}
        />
        {!revealed && actual.span && <MonthPicker month={guessMonth} onChange={setGuessMonth} />}
        <div className="actions">
          {!revealed ? (
            <>
              <div className="guess-readout">
                {actual.span && guessMonth ? formatDate({ year: guess, month: guessMonth }) : formatYear(guess)}
              </div>
              <button className="primary" onClick={submit}>Guess</button>
            </>
          ) : (
            <>
              <div className="reveal-text">
                It was <b>{shown(last.actual)}</b>. {revealOff(offBy(last.guess, last.actual))}
                {last.actual.span && (
                  <span className="month-bonus">
                    {' '}{last.monthPoints > 0 ? `Month bonus +${last.monthPoints}` : last.guess.month ? 'No month bonus' : 'Month skipped'}
                    {' '}(the map looked like this {formatSpan(last.actual.span)})
                  </span>
                )}
                <span className="pts">+{last.points.toLocaleString()}</span>
              </div>
              <button className="primary" onClick={next}>
                {round + 1 >= ROUNDS ? 'See results' : 'Next round'}
              </button>
            </>
          )}
        </div>
        {!revealed && <p className="fine">Drag the timeline or use ← → (Shift for big steps). Scroll the map to zoom in on smaller states.</p>}
      </section>
    </div>
  )
}

// A round's date: with its month in month bonus rounds, else just the year (the map was the same all year).
const shown = (round) => (round.span ? formatDate(round) : formatYear(round.year))

// "You were 3 years off." / "Spot on!"
function revealOff(off) {
  return off === 'spot on' ? 'Spot on!' : `You were ${off}.`
}

// Month bonus rounds: twelve month buttons, optional. Clicking the chosen month again clears it.
function MonthPicker({ month, onChange }) {
  return (
    <div className="months" role="radiogroup" aria-label="Month (bonus)">
      {MONTH_NAMES.map((name, i) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={month === i + 1}
          className={month === i + 1 ? 'on' : ''}
          onClick={() => onChange(month === i + 1 ? null : i + 1)}
        >
          {name.slice(0, 3)}
        </button>
      ))}
      <span className="months-hint">Bonus: the borders changed this year. Guess the month for up to +{MONTH_POINTS}</span>
    </div>
  )
}

// Required by the data licences (Cliopatria is CC BY 4.0: credit, licence link, note of changes).
// OpenHistoricalMap is CC0 and needs no credit, but gets one anyway.
function Credits() {
  return (
    <p className="fine credits">
      Borders:{' '}
      <a href="https://github.com/Seshat-Global-History-Databank/cliopatria">Cliopatria</a>, Seshat Global
      History Databank,{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> (simplified and recoloured);
      from 2000, <a href="https://www.openhistoricalmap.org">OpenHistoricalMap</a>.
      Flags: <a href="https://commons.wikimedia.org">Wikimedia Commons</a> (public domain), chosen with{' '}
      <a href="https://www.wikidata.org">Wikidata</a>. Coastlines: <a href="https://www.naturalearthdata.com">Natural Earth</a>.
    </p>
  )
}
