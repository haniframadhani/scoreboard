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
  const accent = index % 2 === 0 ? 'border-l-orange' : 'border-l-blue'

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
      className={`flex flex-col gap-3 rounded-md border border-l-4 ${accent} border-line bg-bg p-4 shadow-sm`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex flex-1 flex-col gap-1">
          <span className="sr-only">Team name</span>
          <input
            aria-label="Team name"
            className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 font-body text-lg font-bold text-ink focus:outline-2 focus:outline-blue"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName()
            }}
          />
        </label>
        <output
          aria-label="Current score"
          className="font-display rounded-md bg-ink px-4 py-2 text-2xl font-extrabold text-bg"
        >
          {score}
        </output>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((delta) => {
          const up = delta > 0
          return (
            <button
              key={delta}
              type="button"
              aria-label={`${delta > 0 ? 'Add' : 'Subtract'} ${Math.abs(delta)}`}
              onClick={() => addScore(id, delta)}
              className={`min-h-10 rounded-md px-3 py-2 font-body font-bold text-white focus:outline-2 focus:outline-ink ${
                up ? 'bg-green' : 'bg-coral'
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </button>
          )
        })}

        <div className="flex items-center gap-2">
          <input
            aria-label="Custom amount"
            className="w-20 rounded-md border border-line px-2 py-2 text-right font-body text-ink focus:outline-2 focus:outline-blue"
            inputMode="numeric"
            placeholder="custom"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') applyCustom(1)
            }}
          />
          <button
            type="button"
            onClick={() => applyCustom(1)}
            className="min-h-10 rounded-md bg-green px-3 py-2 font-body font-bold text-white focus:outline-2 focus:outline-ink"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => applyCustom(-1)}
            className="min-h-10 rounded-md bg-coral px-3 py-2 font-body font-bold text-white focus:outline-2 focus:outline-ink"
          >
            Subtract
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Remove "${name}"?`)) removeTeam(id)
          }}
          className="min-h-10 rounded-md border border-line px-3 py-2 font-body font-bold text-ink focus:outline-2 focus:outline-blue"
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
    <main className="flex min-h-dvh flex-col gap-6 bg-bg p-4 font-body text-ink sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h1 className="font-display text-3xl font-extrabold">Operator</h1>
        <button
          type="button"
          onClick={openAudience}
          className="min-h-10 rounded-md bg-blue px-4 py-2 font-body font-bold text-white focus:outline-2 focus:outline-ink"
        >
          Open audience page
        </button>
      </header>

      <label className="flex flex-col gap-1">
        <span className="font-display font-bold text-blue">Show title</span>
        <input
          aria-label="Show title"
          className="rounded-md border border-line px-3 py-2 font-body text-lg font-bold text-ink focus:outline-2 focus:outline-blue"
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
        className="flex flex-wrap items-end gap-3"
      >
        <label className="flex flex-1 flex-col gap-1">
          <span className="font-display font-bold text-orange">Team or person name</span>
          <input
            aria-label="Team or person name"
            className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 font-body text-ink focus:outline-2 focus:outline-blue"
            disabled={atMax}
            placeholder={atMax ? `Maximum of ${MAX_TEAMS} teams reached` : 'Add a team'}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={atMax}
          className="min-h-10 rounded-md bg-orange px-4 py-2 font-body font-bold text-white focus:outline-2 focus:outline-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          Add team
        </button>
        {atMax ? (
          <p className="basis-full font-body text-sm font-bold text-ink">
            Maximum of {MAX_TEAMS} teams reached
          </p>
        ) : null}
      </form>

      {teams.length === 0 ? (
        <p className="rounded-md border border-dashed border-line p-8 text-center font-body text-ink">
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
            className="min-h-10 rounded-md border border-line px-4 py-2 font-body font-bold text-ink focus:outline-2 focus:outline-blue"
          >
            Reset scores
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Remove all teams?')) clearAll()
            }}
            className="min-h-10 rounded-md bg-coral px-4 py-2 font-body font-bold text-white focus:outline-2 focus:outline-ink"
          >
            Clear all teams
          </button>
        </footer>
      ) : null}

      <p className="font-body text-sm text-ink/60">
        <a className="font-bold text-blue" href="#/">
          Back
        </a>
      </p>
    </main>
  )
}
