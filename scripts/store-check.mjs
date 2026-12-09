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
assert.deepEqual(store.getState(), {
  title: 'Quiz Show',
  teams: [],
  sortByRank: false,
  winner: null,
})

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
// Unknown team ids and zero deltas change nothing.
store.addScore('missing', 5)
store.addScore(id, 0)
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
// State saved before the end-show feature has no winner field and still loads.
assert.equal(store.getState().winner, null)

// A wrongly shaped payload is rejected by the type guard.
data.set(KEY, JSON.stringify({ title: 'x', teams: [{ id: 1 }] }))
handlers.storage({ key: KEY })
assert.equal(store.getState().title, 'Other Tab')

// sortByRank is optional in saved data and can be toggled.
store.setSortByRank(true)
assert.equal(store.getState().sortByRank, true)
store.setSortByRank(false)
assert.equal(store.getState().sortByRank, false)

// addScore is undoable; undo puts the previous score back.
const red = store.getState().teams[0]
store.addScore(red.id, 5)
assert.equal(red.id, store.getState().teams[0].id)
assert.equal(store.getState().teams[0].score, 12)
assert.equal(store.canUndo(), true)
store.undoLastScore()
assert.equal(store.getState().teams[0].score, 7)
assert.equal(store.canUndo(), false)
// Undoing without history is a no-op.
store.undoLastScore()
assert.equal(store.getState().teams[0].score, 7)

// resetScores is undoable too.
store.addScore(red.id, 30)
store.resetScores()
assert.ok(store.getState().teams.every((team) => team.score === 0))
store.undoLastScore()
assert.equal(store.getState().teams[0].score, 37)
// The first change is still in the history, so undo once more.
store.undoLastScore()
assert.equal(store.getState().teams[0].score, 7)
assert.equal(store.canUndo(), false)

// A remote change (storage event) clears the local undo history.
store.addScore(red.id, 5)
assert.equal(store.canUndo(), true)
data.set(KEY, JSON.stringify(store.getState()))
handlers.storage({ key: KEY })
assert.equal(store.canUndo(), false)
assert.equal(store.getState().teams[0].score, 12)

// removeTeam clears the undo history for removed teams.
store.addScore(red.id, -5)
assert.equal(store.canUndo(), true)
store.removeTeam(red.id)
assert.equal(store.canUndo(), false)

// importState accepts a valid state (sortByRank defaults to false) and rejects bad ones.
assert.equal(store.importState({ title: 'Imported', teams: [{ id: 'a', name: 'A', score: 3 }] }), true)
assert.equal(store.getState().title, 'Imported')
assert.equal(store.getState().sortByRank, false)
assert.equal(store.importState({ title: 'X', teams: [{ id: 'a', name: 'A', score: 1.5 }] }), false)
assert.equal(
  store.importState({ title: 'X', teams: [{ id: 'a', name: 'A', score: 1 }, { id: 'a', name: 'B', score: 1 }] }),
  false,
)
assert.equal(store.importState({ title: 'X', teams: [{ id: 'a', name: '   ', score: 1 }] }), false)
assert.equal(
  store.importState({
    title: 'X',
    teams: ['a', 'b', 'c', 'd', 'e'].map((name) => ({ id: name, name, score: 0 })),
  }),
  false,
)
assert.equal(store.importState({ title: 'X', teams: [{ id: 'a', name: 'A', score: 1 }], sortByRank: true }), true)
assert.equal(store.getState().sortByRank, true)
assert.equal(store.importState({ nope: 1 }), false)
assert.equal(store.getState().title, 'X')

// End show: a single top score is frozen for the audience page.
assert.equal(store.getState().winner, null)
assert.equal(store.revealWinner(), true)
assert.deepEqual(store.getState().winner, { id: 'a', name: 'A', score: 1 })
store.hideWinner()
assert.equal(store.getState().winner, null)

// A tie at the top blocks the reveal.
store.addTeam('B')
const bId = store.getState().teams[1].id
store.addScore(bId, 1)
assert.equal(store.revealWinner(), false)
assert.equal(store.getState().winner, null)

// With one clear leader the reveal succeeds and stores a snapshot.
store.addScore('a', 2)
assert.equal(store.revealWinner(), true)
assert.deepEqual(store.getState().winner, { id: 'a', name: 'A', score: 3 })

// The snapshot is frozen: later score changes do not rewrite it.
store.addScore('a', 4)
assert.deepEqual(store.getState().winner, { id: 'a', name: 'A', score: 3 })

// Renaming the winner updates the frozen name on the audience screen.
store.renameTeam('a', 'Alpha')
assert.equal(store.getState().winner.name, 'Alpha')

// The winner snapshot is persisted with the rest of the state.
assert.equal(JSON.parse(data.get(KEY)).winner.name, 'Alpha')
handlers.storage({ key: KEY })
assert.equal(store.getState().winner.name, 'Alpha')

// Reset scores ends the reveal, even when every score is already 0.
store.resetScores()
assert.equal(store.getState().winner, null)
store.addScore('a', 5)
assert.equal(store.revealWinner(), true)
store.removeTeam('a')
assert.equal(store.getState().winner, null)

// A single team is a valid winner, even though the grid marks no leader.
assert.equal(store.revealWinner(), true)
assert.deepEqual(store.getState().winner, { id: bId, name: 'B', score: 0 })
store.resetScores()
assert.equal(store.getState().winner, null)

// Importing a scoreboard always starts on the board, never on a winner screen.
assert.equal(
  store.importState({
    title: 'Imported winner',
    teams: [{ id: 'c', name: 'C', score: 5 }],
    winner: { id: 'c', name: 'C', score: 5 },
  }),
  true,
)
assert.equal(store.getState().winner, null)
assert.equal(
  store.importState({ title: 'Bad winner', teams: [], winner: { id: 'c', name: 'C', score: 1.5 } }),
  false,
)
assert.equal(store.getState().title, 'Imported winner')

// A malformed stored winner rejects the whole payload, keeping the live state.
data.set(KEY, JSON.stringify({ title: 'Bad tab', teams: [], winner: { id: 'x', score: 1 } }))
handlers.storage({ key: KEY })
assert.equal(store.getState().title, 'Imported winner')

store.clearAll()
assert.deepEqual(store.getState().teams, [])
assert.equal(store.getState().winner, null)
assert.equal(store.revealWinner(), false)

console.log('store-check: all assertions passed')
// The store opens a BroadcastChannel, which keeps Node's event loop alive.
process.exit(0)
