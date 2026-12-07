import { useScoreboard, type Team } from '../store'

const ACCENTS = ['bg-orange', 'bg-blue', 'bg-purple', 'bg-pink'] as const

/** Rank 1 is the highest score. Tied scores share a rank and the next rank skips (1, 1, 3). */
function rankOf(team: Team, teams: Team[]): number {
  return teams.filter((other) => other.score > team.score).length + 1
}

/** Highest score wins. When every score is tied (including all 0), there is no leader. */
function leaderScore(teams: Team[]): number | null {
  if (teams.length === 0) return null
  const first = teams[0]!.score
  if (teams.every((team) => team.score === first)) return null
  return Math.max(...teams.map((team) => team.score))
}

function gridClass(count: number): string {
  if (count <= 1) return 'grid-cols-1'
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2'
  if (count === 3) return 'grid-cols-1 sm:grid-cols-3'
  return 'grid-cols-1 sm:grid-cols-2'
}

function Card({
  team,
  index,
  rank,
  isLeader,
}: {
  team: Team
  index: number
  rank: number
  isLeader: boolean
}) {
  const accent = ACCENTS[index % ACCENTS.length]!
  return (
    <article
      className={`flex flex-col items-center justify-center gap-4 rounded-lg border-4 bg-bg p-6 text-center shadow-sm ${
        isLeader ? 'border-orange' : 'border-line'
      }`}
    >
      <span
        aria-label={`Rank ${rank}`}
        className={`flex h-14 w-14 items-center justify-center rounded-full font-display text-2xl font-extrabold text-white ${accent}`}
      >
        {rank}
        {isLeader ? ' ★' : ''}
      </span>
      <h2 className="font-display text-3xl font-bold text-ink break-words">{team.name}</h2>
      <p
        className={`font-display font-extrabold leading-none ${
          isLeader ? 'text-orange text-7xl' : 'text-blue text-6xl'
        }`}
      >
        {team.score}
      </p>
    </article>
  )
}

export default function Display() {
  const { title, teams } = useScoreboard()
  const top = leaderScore(teams)

  if (teams.length === 0) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg p-8 text-center font-body">
        <h1 className="font-display text-5xl font-extrabold text-blue">{title}</h1>
        <p className="font-body text-xl text-ink">Waiting for the teams…</p>
      </main>
    )
  }

  return (
    <main className="flex min-h-dvh flex-col gap-6 bg-bg p-4 font-body sm:p-8">
      <h1 className="text-center font-display text-5xl font-extrabold text-blue">{title}</h1>
      <section
        className={`grid flex-1 gap-4 ${gridClass(teams.length)}`}
        aria-label="Scoreboard"
      >
        {teams.map((team, index) => (
          <Card
            key={team.id}
            team={team}
            index={index}
            rank={rankOf(team, teams)}
            isLeader={top !== null && team.score === top}
          />
        ))}
      </section>
    </main>
  )
}
