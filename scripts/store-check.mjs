// Self-check for src/store.ts. Run: node scripts/store-check.mjs
import assert from 'node:assert/strict'

const KEY = 'quiz-scoreboard:v1'
const data = new Map([[KEY, '{not json']])
globalThis.localStorage = {
  getItem: (k) => data.get(k) ?? null,
  setItem: (k, v) => data.set(k, v),
}

const handlers = {}
globalThis.window = {
  addEventListener: (type, fn) => {
    handlers[type] = fn
  },
}

const store = await import('../src/store.ts')

// Corrupt JSON falls back to the default state instead of throwing.
assert.deepEqual(store.getState(), { title: 'Quiz Show', teams: [] })

// Snapshot stability: the same reference until the state actually changes.
const before = store.getState()
assert.equal(store.getState(), before)

// Titles and team names are stored as given and trimmed.
store.setTitle('Trivia Night')
assert.equal(store.getState().title, 'Trivia Night')
store.addTeam('   ')
assert.equal(store.getState().teams.length, 0)
store.addTeam('  Red Team  ')
assert.equal(store.getState().teams[0].name, 'Red Team')
assert.equal(store.getState().teams[0].score, 0)
assert.notEqual(store.getState(), before)

// Scores are integers and may go negative; fractions are truncated.
const id = store.getState().teams[0].id
store.addScore(id, 5)
store.addScore(id, 2.9)
store.addScore(id, -20)
assert.equal(store.getState().teams[0].score, -13)
store.addScore(id, Number.NaN)
assert.equal(store.getState().teams[0].score, -13)

// MAX_TEAMS is enforced in the store, not just in the UI.
for (const name of ['Blue', 'Green', 'Yellow', 'Fifth']) store.addTeam(name)
assert.equal(store.getState().teams.length, store.MAX_TEAMS)

// Rename ignores blank input, reset zeroes every score, clear empties the list.
store.renameTeam(id, '   ')
assert.equal(store.getState().teams[0].name, 'Red Team')
store.renameTeam(id, 'Red')
assert.equal(store.getState().teams[0].name, 'Red')
store.addScore(id, 30)
store.resetScores()
assert.ok(store.getState().teams.every((team) => team.score === 0))

// Persisted JSON is written back and can be re-read by another tab.
assert.equal(JSON.parse(data.get(KEY)).teams.length, 4)
data.set(
  KEY,
  JSON.stringify({ title: 'Other Tab', teams: [{ id: 'a', name: 'A', score: 7 }] }),
)
handlers.storage({ key: KEY })
assert.equal(store.getState().title, 'Other Tab')
assert.equal(store.getState().teams[0].score, 7)

// A wrongly shaped payload is rejected by the type guard.
data.set(KEY, JSON.stringify({ title: 'x', teams: [{ id: 1 }] }))
handlers.storage({ key: KEY })
assert.equal(store.getState().title, 'Other Tab')

store.clearAll()
assert.deepEqual(store.getState().teams, [])

console.log('store-check: all assertions passed')
// The store opens a BroadcastChannel, which keeps Node's event loop alive.
process.exit(0)
