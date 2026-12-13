import { useEffect, useRef, useState } from 'react'
import MapView, { preloadYear, monthSpan } from './MapView'
import Timeline from './Timeline'
import {
  PERIODS, ROUNDS, MAX_POINTS, MONTHS_FROM, MONTH_NAMES, MONTH_POINTS,
  pickRounds, scoreGuess, formatYear, formatDate, formatSpan, offBy, rating, periodDates, timelineFor,
} from './game'
import { yearOf, monthOf, monthIndex } from './dates'

export default function App() {
  const [phase, setPhase] = useState('menu') // menu | guessing | reveal | summary
  const [periodKey, setPeriodKey] = useState('all')
  const [rounds, setRounds] = useState([]) // [{ year, month, span }]: span set for month bonus rounds
  const [round, setRound] = useState(0)
  const [guess, setGuess] = useState(1000) // in the timeline's unit: a year, or a month index in the world wars
  const [guessMonth, setGuessMonth] = useState(null)
  const [results, setResults] = useState([])
  const game = useRef(null) // the rounds of the game being played, to drop late answers from an earlier one
  const [showHelp, setShowHelp] = useState(false)

  const actual = rounds[round]
  const period = PERIODS[periodKey]
  const scale = timelineFor(periodKey)
  const total = results.reduce((s, r) => s + r.points, 0)

  useEffect(() => {
    const n = rounds[round + 1]
    if (n) preloadYear(n.year, n.month)
  }, [rounds, round])

  function start(key) {
    const rs = pickRounds(key)
    // Dev only: ?year=1815 (or ?year=1991-12) makes the first round that date, for checking a map.
    const forced = import.meta.env.DEV && new URLSearchParams(location.search).get('year')?.match(/^(\d{1,4})(?:-(\d{1,2}))?$/)
    if (forced) {
      const year = +forced[1]
      rs[0] = { year, month: year >= MONTHS_FROM ? +forced[2] || 1 : null }
    }
    preloadYear(rs[0].year, rs[0].month)
    game.current = rs
    setPeriodKey(key)
    setRounds(rs)
    // Which rounds have a month bonus: those whose map changes during the year (see monthSpan). Each
    // needs its round's data, so they are worked out one at a time, in order: the first round's map
    // doesn't wait for the others' downloads (on a phone they'd share the connection).
    ;(async () => {
      for (const [i, r] of rs.entries()) {
        const span = r.month ? await monthSpan(r.year, r.month).catch(() => null) : null
        if (game.current !== rs) return
        if (span) setRounds((cur) => cur.map((x, j) => (j === i ? { ...x, span } : x)))
      }
    })()
    if (!localStorage.getItem('hg-help-seen')) setShowHelp(true)
    setRound(0)
    setResults([])
    setGuess(timelineFor(key).start)
    setGuessMonth(null)
    setPhase('guessing')
  }

  function closeHelp() {
    localStorage.setItem('hg-help-seen', '1')
    setShowHelp(false)
  }

  function submit() {
    const g = period.months
      ? { year: yearOf(guess), month: monthOf(guess) }
      : { year: guess, month: actual.span ? guessMonth : null }
    const { points, monthPoints } = scoreGuess(g, actual, period)
    setResults((r) => [...r, { actual, guess: g, points, monthPoints }])
    setPhase('reveal')
  }

  function next() {
    if (round + 1 >= ROUNDS) return setPhase('summary')
    setRound(round + 1)
    setGuess(scale.start)
    setGuessMonth(null)
    setPhase('guessing')
  }

  if (phase === 'menu') {
    return (
      <div className="menu">
        <h1>History Guesser</h1>
        <p className="tagline">
          You're shown the borders of the world at some moment in the past.
          <br />Read the empires, kingdoms and tribes, then guess when.
        </p>
        <div className="period-grid">
          {Object.entries(PERIODS).map(([key, p]) => (
            <button key={key} className="period-btn" onClick={() => start(key)}>
              {p.label}
              <small>{periodDates(p)}</small>
            </button>
          ))}
        </div>
        <p className="fine">
          {ROUNDS} rounds · up to {MAX_POINTS.toLocaleString()} points each
          <br />From {MONTHS_FROM} on, some rounds have a month bonus: when the borders changed during
          that year, guess the month for up to +{MONTH_POINTS}. In the world wars you guess the month itself.
        </p>
        <p className="fine">
          <button type="button" className="link" onClick={() => setShowHelp(true)}>How to play</button>
        </p>
        <AboutBorders />
        <Credits />
        {showHelp && <Help onClose={closeHelp} />}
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
                <td>{shown(r.actual, period)}</td>
                <td>{formatDate(r.guess)}</td>
                <td>{offBy(r.guess, r.actual, period).replace(/ off$/, '')}</td>
                <td>{r.points.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="row">
          <button className="primary" onClick={() => start(periodKey)}>Play again</button>
          <button onClick={() => setPhase('menu')}>Change period</button>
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
          <span>{period.label}</span>
          <span>Round <b>{round + 1}</b>/{ROUNDS}</span>
          <span>Score <b>{total.toLocaleString()}</b></span>
        </div>
      </header>

      {showHelp && <Help onClose={closeHelp} />}
      <MapView year={actual.year} month={actual.month} />

      <section className="panel">
        <Timeline
          scale={scale}
          guess={guess}
          onChange={setGuess}
          actual={revealed ? (period.months ? monthIndex(actual.year, actual.month) : actual.year) : undefined}
          actualLabel={revealed ? formatDate(actual) : undefined}
          locked={revealed}
        />
        {!revealed && !period.months && actual.span && <MonthPicker month={guessMonth} onChange={setGuessMonth} />}
        <div className="actions">
          {!revealed ? (
            <>
              <div className="guess-readout">
                {period.months ? scale.format(guess) : actual.span && guessMonth ? formatDate({ year: guess, month: guessMonth }) : formatYear(guess)}
              </div>
              <button className="primary" onClick={submit}>Guess</button>
            </>
          ) : (
            <>
              <div className="reveal-text">
                It was <b>{shown(last.actual, period)}</b>. {revealOff(offBy(last.guess, last.actual, period))}
                {last.actual.span && (
                  <span className="month-bonus">
                    {!period.months && ` ${last.monthPoints > 0 ? `Month bonus +${last.monthPoints}` : last.guess.month ? 'No month bonus' : 'Month skipped'}`}
                    {last.actual.span.from !== last.actual.span.to && ` (the map looked like this ${formatSpan(last.actual.span)})`}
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

// A round's date: with its month when it has one that shows (month bonus rounds, the world wars),
// else just the year (the map was the same all year).
const shown = (round, p) => (p.months || round.span ? formatDate(round) : formatYear(round.year))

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

// The rules, shown over the first round of a player's first game, and from the menu.
function Help({ onClose }) {
  return (
    <div className="help-backdrop" onClick={onClose}>
      <div className="help" role="dialog" aria-labelledby="help-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="help-title">How to play</h2>
        <ol>
          <li>
            <b>Read the map.</b> It shows the world's borders at one moment in the period you picked.
            Hover over or tap a territory for its name; from 1500 on, flags help too. Scroll or pinch to zoom.
          </li>
          <li>
            <b>Guess the date.</b> Drag the timeline (or use the arrow keys) and press Guess. The closer you are,
            the more points, up to {MAX_POINTS.toLocaleString()} a round. Far back in time, being a few decades
            off still scores well; in the world wars, you guess the month.
          </li>
          <li>
            <b>Month bonus.</b> From {MONTHS_FROM} on, when the borders changed during that year, you can also
            pick the month for up to +{MONTH_POINTS}. It's optional.
          </li>
        </ol>
        <p className="fine">
          Tip: look for the newest country you recognise, and for the ones that have disappeared.
        </p>
        <button className="primary" onClick={onClose} autoFocus>Got it</button>
      </div>
    </div>
  )
}

// What the borders mean, for the disputed cases (Crimea, Kosovo, Taiwan, Western Sahara, Palestine, …).
function AboutBorders() {
  return (
    <details className="fine about">
      <summary>How the borders are drawn</summary>
      <p>
        The map shows who actually controlled the land at the time, not who claimed it or who should
        have it. Land held by an occupying army is drawn in the occupier's colour; the sides of a civil
        war are drawn as territories of their own. Regions that ran themselves without open war (such
        as Northern Cyprus or Transnistria) are shown inside the country they are part of, with a dotted
        outline. Places with a status of their own on most world maps, such as Western Sahara or the
        Palestinian territories, are shown apart. None of this is a statement about whose land it is.
      </p>
    </details>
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
