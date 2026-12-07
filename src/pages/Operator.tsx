import { useState } from 'react'
import {
  MAX_TEAMS,
  addScore,
  addTeam,
  clearAll,
  removeTeam,
  renameTeam,
  resetScores,
  setTitle,
  useScoreboard,
} from '../store'

const AUDIENCE_WINDOW = 'quiz-scoreboard-audience'
const PRESETS = [-10, -5, -1, +1, +5, +10]

const field =
  'rounded-lg border border-line bg-bg px-3 py-2.5 font-body text-ink focus-visible:border-blue focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue'
const action =
  'min-h-11 rounded-lg px-4 py-2.5 font-body font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue'

function openAudience() {
  const url = `${window.location.pathname}#/display`
  // Named target: repeat clicks reuse the same window instead of opening more.
  window.open(url, AUDIENCE_WINDOW)
}

function TeamRow({
  id,
  index,
  name,
  score,
}: {
  id: string
  index: number
  name: string
  score: number
}) {
  const [draftName, setDraftName] = useState(name)
  const [amount, setAmount] = useState('')
  const edge = index % 2 === 0 ? 'border-l-orange' : 'border-l-blue'

  function commitName() {
    if (draftName.trim() === '') setDraftName(name)
    else renameTeam(id, draftName)
  }

  function applyCustom(sign: 1 | -1) {
    const value = Number.parseInt(amount, 10)
    if (Number.isNaN(value)) return
    addScore(id, sign * value)
    setAmount('')
  }

  return (
    <li
      className={`flex flex-col gap-3 rounded-xl border border-l-[0.4rem] ${edge} border-line bg-bg p-4`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-body text-xs font-bold tracking-wide text-ink/70">Team name</span>
          <input
            aria-label="Team name"
            className={`${field} min-w-0 text-lg font-bold`}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName()
            }}
          />
        </label>
        <div className="flex flex-col items-end gap-1">
          <span className="font-body text-xs font-bold tracking-wide text-ink/70">Score</span>
          <output
            aria-label="Current score"
            className="font-display min-w-[4.5rem] rounded-lg border border-line bg-line/40 px-4 py-1 text-right text-3xl font-extrabold tabular-nums text-blue"
          >
            {score}
          </output>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((delta) => {
          const up = delta > 0
          return (
            <button
              key={delta}
              type="button"
              aria-label={`${delta > 0 ? 'Add' : 'Subtract'} ${Math.abs(delta)}`}
              onClick={() => addScore(id, delta)}
              className={`${action} min-w-14 text-lg text-ink ${
                up
                  ? 'bg-green hover:bg-green/80 active:bg-green/70'
                  : 'bg-coral hover:bg-coral/80 active:bg-coral/70'
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </button>
          )
        })}

        <div className="flex items-center gap-2">
          <input
            aria-label="Custom amount"
            className={`${field} w-24 text-right tabular-nums`}
            inputMode="numeric"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyCustom(1)
            }}
          />
          <button
            type="button"
            onClick={() => applyCustom(1)}
            className={`${action} bg-green text-ink hover:bg-green/80 active:bg-green/70`}
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => applyCustom(-1)}
            className={`${action} bg-coral text-ink hover:bg-coral/80 active:bg-coral/70`}
          >
            Subtract
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Remove "${name}"?`)) removeTeam(id)
          }}
          className={`${action} border border-line text-ink hover:bg-line/60 active:bg-line`}
        >
          Remove
        </button>
      </div>
    </li>
  )
}

export default function Operator() {
  const { title, teams } = useScoreboard()
  const [newName, setNewName] = useState('')
  const atMax = teams.length >= MAX_TEAMS

  return (
    <div className="flex min-h-dvh flex-col bg-bg font-body text-ink">
      <div className="flex h-2" aria-hidden="true">
        <span className="flex-1 bg-orange" />
        <span className="flex-1 bg-blue" />
      </div>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <h1 className="font-display text-3xl font-extrabold text-orange-deep">Operator</h1>
          <button
            type="button"
            onClick={openAudience}
            className={`${action} bg-blue text-white hover:bg-blue/90 active:bg-blue/80`}
          >
            Open audience page
          </button>
        </header>

        <label className="flex flex-col gap-1">
          <span className="font-body text-xs font-bold tracking-wide text-ink/70">Show title</span>
          <input
            aria-label="Show title"
            className={`${field} text-lg font-bold`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            addTeam(newName)
            setNewName('')
          }}
          className="flex flex-col gap-2 rounded-xl border border-line bg-line/30 p-3"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-body text-xs font-bold tracking-wide text-ink/70">
                Team or person name
              </span>
              <input
                aria-label="Team or person name"
                className={field}
                disabled={atMax}
                placeholder="e.g. The Blue Barracudas"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </label>
            <button
              type="submit"
              disabled={atMax}
              className={`${action} bg-orange text-ink hover:bg-orange/90 active:bg-orange/80 disabled:bg-line disabled:text-ink/50`}
            >
              Add team
            </button>
          </div>
          {atMax ? (
            <p className="font-body text-sm font-bold text-orange-deep">
              Maximum of {MAX_TEAMS} teams reached
            </p>
          ) : null}
        </form>

        {teams.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-line p-8 text-center font-body text-ink">
            No teams yet. Add the first team above.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {teams.map((team, index) => (
              <TeamRow
                key={team.id}
                id={team.id}
                index={index}
                name={team.name}
                score={team.score}
              />
            ))}
          </ul>
        )}

        {teams.length > 0 ? (
          <footer className="flex flex-wrap gap-3 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all scores to 0?')) resetScores()
              }}
              className={`${action} border border-line text-ink hover:bg-line/60 active:bg-line`}
            >
              Reset scores
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Remove all teams?')) clearAll()
              }}
              className={`${action} bg-coral text-ink hover:bg-coral/80 active:bg-coral/70`}
            >
              Clear all teams
            </button>
          </footer>
        ) : null}

        <p className="mt-auto pt-6 font-body text-sm">
          <a
            className="rounded font-bold text-blue underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
            href="#/"
          >
            Back
          </a>
        </p>
      </main>
    </div>
  )
}
