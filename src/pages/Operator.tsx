import { useEffect, useRef, useState } from 'react'
import { useIconHover } from '@animateicons/react'
import { MonitorIcon } from '@animateicons/react/lucide/monitor-icon'
import { Trash2Icon } from '@animateicons/react/lucide/trash-2-icon'
import { TrophyIcon } from '@animateicons/react/lucide/trophy-icon'
import { UndoIcon } from '@animateicons/react/lucide/undo-icon'
import {
  MAX_TEAMS,
  addScore,
  addTeam,
  clearAll,
  getState,
  hideWinner,
  importState,
  removeTeam,
  renameTeam,
  resetScores,
  revealWinner,
  setSortByRank,
  setTitle,
  undoLastScore,
  useCanUndo,
  useScoreboard,
} from '../store'

const AUDIENCE_WINDOW = 'quiz-scoreboard-audience'
const PRESETS = [-10, -5, -1, +1, +5, +10]

/** One accent per creation slot: yellow, pink, purple, cyan. */
const BADGES = [
  'bg-yellow text-ink',
  'bg-pink text-white',
  'bg-purple text-white',
  'bg-cyan text-ink',
] as const

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue'
const field =
  `h-10 w-full rounded-lg border-2 border-line bg-bg px-3 font-body text-base text-ink outline-none transition-colors placeholder:text-muted/70 focus-visible:border-blue ${focusRing}`
const action =
  `inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 font-body font-bold transition-colors ${focusRing}`
const secondary = `${action} border-2 border-line bg-bg text-ink hover:bg-surface active:bg-line/60`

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
  isLeader,
}: {
  id: string
  index: number
  name: string
  score: number
  isLeader: boolean
}) {
  const [draftName, setDraftName] = useState(name)
  const [amount, setAmount] = useState('')
  const trash = useIconHover()
  const badge = BADGES[index % BADGES.length]!
  const edge = index % 2 === 0 ? 'bg-orange' : 'bg-blue'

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
    <li className="relative overflow-hidden rounded-2xl border-2 border-line bg-bg shadow-sm">
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${edge}`} />

      <div className="flex flex-col gap-4 py-[1.1875rem] pr-5 pl-6">
        <div className="flex items-center gap-2">
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-full font-display text-lg font-extrabold ${badge}`}
          >
            {index + 1}
          </span>

          <input
            aria-label={`Team name: ${name}`}
            className="h-11 min-w-0 flex-1 rounded-lg bg-surface px-3 font-body text-lg font-bold text-ink outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue"
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName()
            }}
          />

          <output
            aria-label="Current score"
            className={`flex h-11 min-w-[4.125rem] shrink-0 -ml-1.5 items-center justify-center rounded-lg border-2 px-2 font-display text-[2rem] leading-none font-extrabold tabular-nums ${
              isLeader
                ? 'border-orange bg-orange-tint text-orange-deep'
                : 'border-transparent bg-blue-tint text-blue'
            }`}
          >
            {score}
          </output>

          <button
            type="button"
            aria-label={`Remove ${name}`}
            title="Remove team"
            {...trash.triggerProps}
            onClick={() => {
              if (window.confirm(`Remove "${name}"?`)) removeTeam(id)
            }}
            className={`${secondary} size-11 shrink-0 px-0 text-muted hover:text-coral`}
          >
            <Trash2Icon ref={trash.ref} size={16} className="shrink-0" />
          </button>
        </div>

        <div className="grid grid-cols-6 gap-2">
          {PRESETS.map((delta) => {
            const up = delta > 0
            return (
              <button
                key={delta}
                type="button"
                aria-label={`${up ? 'Add' : 'Subtract'} ${Math.abs(delta)}`}
                onClick={() => addScore(id, delta)}
                className={`h-11 rounded-lg font-body text-base font-bold text-ink transition-colors ${focusRing} ${
                  up ? 'bg-green hover:bg-green/85 active:bg-green/75' : 'bg-coral hover:bg-coral/85 active:bg-coral/75'
                }`}
              >
                {up ? `+${delta}` : delta}
              </button>
            )
          })}
        </div>

        <div className="flex gap-2">
          <input
            aria-label="Custom amount"
            className={`${field} h-11 min-w-0 flex-1`}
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
            className={`${action} shrink-0 bg-green text-sm text-ink hover:bg-green/85 active:bg-green/75`}
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => applyCustom(-1)}
            className={`${action} shrink-0 bg-coral text-sm text-ink hover:bg-coral/85 active:bg-coral/75`}
          >
            Subtract
          </button>
        </div>
      </div>
    </li>
  )
}

export default function Operator() {
  const { title, teams, sortByRank, winner } = useScoreboard()
  const canUndo = useCanUndo()
  const [newName, setNewName] = useState('')
  const [showDataStatus, setShowDataStatus] = useState('')
  const nameInput = useRef<HTMLInputElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const undoIcon = useIconHover()
  const screenIcon = useIconHover()
  const trophyIcon = useIconHover()
  const atMax = teams.length >= MAX_TEAMS

  // Highest score, or null when every team is tied (including all zero).
  const top =
    teams.length === 0 || teams.every((team) => team.score === teams[0]!.score)
      ? null
      : Math.max(...teams.map((team) => team.score))

  // Ending the show needs one clear winner; a tie at the top blocks it.
  const topScore = teams.length === 0 ? null : Math.max(...teams.map((team) => team.score))
  const topTeams = topScore === null ? [] : teams.filter((team) => team.score === topScore)
  const uniqueLeader = topTeams.length === 1 ? topTeams[0] : undefined

  // Ctrl/Cmd+Z undoes the last score change; Alt+N jumps to the add-team field.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'z' &&
        !typing
      ) {
        event.preventDefault()
        undoLastScore()
        return
      }
      if (event.altKey && !event.metaKey && !event.ctrlKey && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        nameInput.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function exportJson() {
    const json = JSON.stringify(getState(), null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `quiz-scoreboard-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setShowDataStatus(`Exported ${getState().teams.length} team(s) as JSON.`)
  }

  async function importFile(file: File | undefined) {
    if (file === undefined) return
    if (!window.confirm('Replace the current scoreboard with this file?')) return
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!importState(parsed)) throw new Error('invalid')
      setShowDataStatus(`Imported "${getState().title}" with ${getState().teams.length} team(s).`)
    } catch {
      setShowDataStatus('That file is not a valid scoreboard. Nothing was changed.')
    }
  }

  return (
    <div className="min-h-dvh bg-surface font-body text-ink">
      <div className="flex h-1.5" aria-hidden="true">
        <span className="flex-1 bg-orange" />
        <span className="flex-1 bg-blue" />
      </div>

      <header className="border-b-2 border-line bg-bg">
        <div className="mx-auto flex w-full max-w-[79rem] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-[2rem] leading-none font-extrabold text-orange-deep">
              Operator
            </h1>
            <span className="rounded-full bg-blue-tint px-3 py-[0.3125rem] font-body text-sm leading-none font-bold text-blue">
              {teams.length} / {MAX_TEAMS} teams active
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!canUndo}
              aria-keyshortcuts="Control+Z Meta+Z"
              {...undoIcon.triggerProps}
              onClick={undoLastScore}
              className={`${secondary} text-base disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <UndoIcon ref={undoIcon.ref} size={16} className="shrink-0" />
              Undo last change
            </button>
            <button
              type="button"
              disabled={winner === null && uniqueLeader === undefined}
              title={
                winner !== null
                  ? 'Return the audience screen to the scoreboard'
                  : uniqueLeader === undefined
                    ? 'A single leader is needed to end the show'
                    : 'Reveal the winner on the audience screen'
              }
              {...trophyIcon.triggerProps}
              onClick={() => {
                if (winner !== null) {
                  hideWinner()
                  return
                }
                if (uniqueLeader === undefined) return
                if (window.confirm(`End the show and reveal "${uniqueLeader.name}" as the winner?`)) {
                  revealWinner()
                }
              }}
              className={`${action} text-[17px] disabled:cursor-not-allowed disabled:opacity-50 ${
                winner === null
                  ? 'bg-orange text-ink hover:bg-orange/90 active:bg-orange/80'
                  : 'bg-blue text-white hover:bg-blue/90 active:bg-blue/80'
              }`}
            >
              <TrophyIcon ref={trophyIcon.ref} size={16} className="shrink-0" />
              {winner === null ? 'End show' : 'Back to scoreboard'}
            </button>
            <button
              type="button"
              {...screenIcon.triggerProps}
              onClick={openAudience}
              className={`${action} text-[17px] bg-blue text-white hover:bg-blue/90 active:bg-blue/80`}
            >
              <MonitorIcon ref={screenIcon.ref} size={16} className="shrink-0" />
              Open audience page
            </button>
            {winner === null && teams.length > 0 && uniqueLeader === undefined ? (
              <span className="font-body text-xs font-bold text-orange-deep">
                A single leader is needed to end the show.
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[79rem] gap-7 px-4 py-[1.625rem] sm:px-6 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="flex flex-col gap-7">
          <section className="rounded-2xl border-2 border-line bg-bg p-5 shadow-sm">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-sm leading-none font-bold text-muted">Show title</span>
              <input
                aria-label="Show title"
                className={`${field} font-semibold`}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="mt-5 flex h-11 cursor-pointer items-center gap-3 rounded-lg bg-surface px-4">
              <input
                type="checkbox"
                checked={sortByRank}
                onChange={(e) => setSortByRank(e.target.checked)}
                className={`size-[1.125rem] shrink-0 appearance-none rounded-full border-2 border-[#cbd5e1] bg-bg checked:border-blue checked:bg-blue ${focusRing}`}
              />
              <span className="font-body text-sm font-bold text-ink">Sort audience grid by rank</span>
            </label>
          </section>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              addTeam(newName)
              setNewName('')
            }}
            className="rounded-2xl border-2 border-line bg-bg p-5 shadow-sm"
          >
            <label className="flex flex-col gap-2">
              <span className="font-body text-sm leading-none font-bold text-muted">Team or person name</span>
              <span className="flex gap-2.5">
                <input
                  aria-label="Team or person name"
                  aria-keyshortcuts="Alt+N"
                  className={`${field} h-10 min-w-0 flex-1`}
                  disabled={atMax}
                  placeholder="e.g. The Blue Barracudas"
                  ref={nameInput}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={atMax}
                  className={`${action} shrink-0 px-5 text-sm ${
                    atMax
                      ? 'cursor-not-allowed bg-[#f2f4f6] text-[#9f9f9f]'
                      : 'bg-orange text-ink hover:bg-orange/90 active:bg-orange/80'
                  }`}
                >
                  Add team
                </button>
              </span>
            </label>
            {atMax ? (
              <p className="mt-2 font-body text-sm font-bold text-orange-deep">
                Maximum of {MAX_TEAMS} teams reached
              </p>
            ) : null}
          </form>

          <section className="rounded-2xl border-2 border-line bg-bg p-5 shadow-sm">
            <h2 className="font-display text-xl leading-tight font-extrabold text-orange-deep">Show data</h2>
            <p className="mt-1 font-body text-sm leading-5 text-muted">
              Export saves the title, teams, and scores as JSON. Import replaces everything.
            </p>
            {showDataStatus ? (
              <p role="status" className="mt-2 font-body text-sm font-bold text-ink">
                {showDataStatus}
              </p>
            ) : null}

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={exportJson}
                className={`${action} bg-blue text-sm text-white hover:bg-blue/90 active:bg-blue/80`}
              >
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className={`${secondary} text-sm`}
              >
                Import JSON
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset all scores to 0?')) resetScores()
                }}
                className={`${secondary} text-sm`}
              >
                Reset scores
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Remove all teams?')) clearAll()
                }}
                className={`${action} bg-coral text-sm text-ink hover:bg-coral/85 active:bg-coral/75`}
              >
                Clear all teams
              </button>
            </div>

            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                void importFile(file)
              }}
            />
          </section>

          <div className="-mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="font-body text-sm text-muted">
              Shortcuts: <span className="font-bold text-ink">Ctrl + Z</span> undo ·{' '}
              <span className="font-bold text-ink">Alt + N</span> add team
            </p>
            <a
              className={`rounded font-body font-bold text-blue underline-offset-2 hover:underline ${focusRing}`}
              href="#/"
            >
              Back
            </a>
          </div>
        </div>

        <section aria-label="Teams">
          {winner !== null ? (
            <div
              role="status"
              className="mb-7 flex items-start gap-3 rounded-2xl border-2 border-orange bg-orange-tint p-4"
            >
              <TrophyIcon aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-orange-deep" />
              <p className="font-body text-sm leading-5 font-bold text-ink">
                <span className="text-orange-deep">Winner screen is live:</span> {winner.name} with{' '}
                {winner.score} points. Score edits stay backstage until you choose Back to scoreboard.
              </p>
            </div>
          ) : null}
          {teams.length === 0 ? (
            <p className="grid min-h-40 place-items-center rounded-2xl border-2 border-dashed border-line bg-bg p-8 text-center font-body text-muted">
              No teams yet. Add the first team on the left.
            </p>
          ) : (
            <ul className="grid gap-7 sm:grid-cols-2">
              {teams.map((team, index) => (
                <TeamRow
                  key={team.id}
                  id={team.id}
                  index={index}
                  name={team.name}
                  score={team.score}
                  isLeader={top !== null && team.score === top}
                />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
