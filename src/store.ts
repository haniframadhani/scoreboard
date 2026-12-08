import { useSyncExternalStore } from 'react'

export const MAX_TEAMS = 4

export type Team = { id: string; name: string; score: number } // integer, may be negative
export type State = {
  title: string
  teams: Team[]
  /** Audience grid sorted high score first. Off keeps creation order. */
  sortByRank: boolean
}

const KEY = 'quiz-scoreboard:v1'
const DEFAULT_STATE: State = { title: 'Quiz Show', teams: [], sortByRank: false }

/**
 * Validates untrusted data (localStorage or an imported file) and returns a
 * clean state, or null. `sortByRank` is optional so state saved before Phase 3
 * still loads instead of being thrown away.
 */
function parseState(value: unknown): State | null {
  if (typeof value !== 'object' || value === null) return null
  const raw = value as Record<string, unknown>
  if (typeof raw.title !== 'string') return null
  if (!Array.isArray(raw.teams) || raw.teams.length > MAX_TEAMS) return null

  const teams: Team[] = []
  const ids = new Set<string>()
  for (const item of raw.teams) {
    if (typeof item !== 'object' || item === null) return null
    const team = item as Record<string, unknown>
    if (typeof team.id !== 'string' || team.id === '' || ids.has(team.id)) return null
    if (typeof team.name !== 'string' || team.name.trim() === '') return null
    if (typeof team.score !== 'number' || !Number.isInteger(team.score)) return null
    ids.add(team.id)
    teams.push({ id: team.id, name: team.name, score: team.score })
  }

  return { title: raw.title, teams, sortByRank: raw.sortByRank === true }
}

/** Reads localStorage. Returns null when the payload is missing or not the right shape. */
function read(): State | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return parseState(parsed)
  } catch {
    return null
  }
}

/** One undoable score change: the scores to put back when it is undone. */
type ScoreChange = { id: string; previous: number }
const undoStack: ScoreChange[][] = []
const MAX_UNDO = 50

function remember(change: ScoreChange[]) {
  if (change.length === 0) return
  undoStack.push(change)
  if (undoStack.length > MAX_UNDO) undoStack.shift()
}

let state: State = read() ?? DEFAULT_STATE
const listeners = new Set<() => void>()
const channel =
  typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(KEY)

function emit() {
  for (const listener of listeners) listener()
}

/** Picks up a change made in another tab. Ignores corrupt payloads, keeps the same object when nothing changed. */
function refresh() {
  const next = read()
  if (next === null) return
  // Another tab changed the scores, so this tab's history no longer applies.
  const hadUndo = undoStack.length > 0
  undoStack.length = 0
  if (JSON.stringify(next) === JSON.stringify(state)) {
    if (hadUndo) emit()
    return
  }
  state = next
  emit()
}

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage is full or blocked: the state stays in memory for this tab only.
  }
  channel?.postMessage(KEY)
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) refresh()
  })
  channel?.addEventListener('message', refresh)
}

export function getState(): State {
  return state
}

export function useScoreboard(): State {
  return useSyncExternalStore(subscribe, getState, getState)
}

/** True when there is a score change to undo. */
export function canUndo(): boolean {
  return undoStack.length > 0
}

export function useCanUndo(): boolean {
  return useSyncExternalStore(subscribe, canUndo, canUndo)
}

export function setTitle(title: string) {
  commit({ ...state, title })
}

export function setSortByRank(sortByRank: boolean) {
  if (state.sortByRank === sortByRank) return
  commit({ ...state, sortByRank })
}

export function addTeam(name: string) {
  const trimmed = name.trim()
  if (trimmed === '' || state.teams.length >= MAX_TEAMS) return
  commit({
    ...state,
    teams: [...state.teams, { id: crypto.randomUUID(), name: trimmed, score: 0 }],
  })
}

export function removeTeam(id: string) {
  // A removed team cannot be restored by undo, so its history goes too.
  undoStack.length = 0
  commit({ ...state, teams: state.teams.filter((team) => team.id !== id) })
}

export function renameTeam(id: string, name: string) {
  const trimmed = name.trim()
  if (trimmed === '') return
  commit({
    ...state,
    teams: state.teams.map((team) => (team.id === id ? { ...team, name: trimmed } : team)),
  })
}

export function addScore(id: string, delta: number) {
  if (!Number.isFinite(delta)) return
  const amount = Math.trunc(delta)
  if (amount === 0) return
  const team = state.teams.find((candidate) => candidate.id === id)
  if (team === undefined) return
  remember([{ id, previous: team.score }])
  commit({
    ...state,
    teams: state.teams.map((candidate) =>
      candidate.id === id ? { ...candidate, score: candidate.score + amount } : candidate,
    ),
  })
}

export function resetScores() {
  const changed = state.teams
    .filter((team) => team.score !== 0)
    .map((team) => ({ id: team.id, previous: team.score }))
  if (changed.length === 0) return
  remember(changed)
  commit({ ...state, teams: state.teams.map((team) => ({ ...team, score: 0 })) })
}

/** Puts back the scores from the newest recorded change. Does nothing on an empty history. */
export function undoLastScore() {
  const change = undoStack.pop()
  if (change === undefined) return
  const previous = new Map(change.map((entry) => [entry.id, entry.previous]))
  commit({
    ...state,
    teams: state.teams.map((team) => {
      const score = previous.get(team.id)
      return score === undefined ? team : { ...team, score }
    }),
  })
}

export function clearAll() {
  undoStack.length = 0
  commit({ ...state, teams: [] })
}

/** Replaces the whole scoreboard from an untrusted file. Returns false when the shape is wrong. */
export function importState(value: unknown): boolean {
  const next = parseState(value)
  if (next === null) return false
  undoStack.length = 0
  commit(next)
  return true
}
