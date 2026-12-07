import { useSyncExternalStore } from 'react'

export const MAX_TEAMS = 4

export type Team = { id: string; name: string; score: number } // integer, may be negative
export type State = { title: string; teams: Team[] }

const KEY = 'quiz-scoreboard:v1'
const DEFAULT_STATE: State = { title: 'Quiz Show', teams: [] }

function isTeam(value: unknown): value is Team {
  if (typeof value !== 'object' || value === null) return false
  const team = value as Record<string, unknown>
  return (
    typeof team.id === 'string' &&
    typeof team.name === 'string' &&
    typeof team.score === 'number' &&
    Number.isInteger(team.score)
  )
}

function isState(value: unknown): value is State {
  if (typeof value !== 'object' || value === null) return false
  const state = value as Record<string, unknown>
  return (
    typeof state.title === 'string' &&
    Array.isArray(state.teams) &&
    state.teams.length <= MAX_TEAMS &&
    state.teams.every(isTeam)
  )
}

/** Reads localStorage. Returns null when the payload is missing or not the right shape. */
function read(): State | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    return isState(parsed) ? parsed : null
  } catch {
    return null
  }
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
  if (JSON.stringify(next) === JSON.stringify(state)) return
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

export function setTitle(title: string) {
  commit({ ...state, title })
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
  commit({
    ...state,
    teams: state.teams.map((team) => (team.id === id ? { ...team, score: team.score + amount } : team)),
  })
}

export function resetScores() {
  commit({ ...state, teams: state.teams.map((team) => ({ ...team, score: 0 })) })
}

export function clearAll() {
  commit({ ...state, teams: [] })
}
