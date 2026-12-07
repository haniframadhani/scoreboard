import { useEffect, useState } from 'react'
import { useScoreboard, type Team } from '../store'

/** One accent per creation slot, so a team keeps its color all show. */
const ACCENTS = [
  { edge: 'border-t-yellow', badge: 'bg-yellow text-ink' },
  { edge: 'border-t-pink', badge: 'bg-pink text-white' },
  { edge: 'border-t-purple', badge: 'bg-purple text-white' },
  { edge: 'border-t-cyan', badge: 'bg-cyan text-ink' },
] as const

const CONFETTI = ['bg-yellow', 'bg-pink', 'bg-green', 'bg-purple', 'bg-cyan', 'bg-coral', 'bg-orange', 'bg-blue']

const SCORE_SIZE: Record<number, string> = {
  1: 'text-[clamp(5rem,30vmin,16rem)]',
  2: 'text-[clamp(4rem,22vmin,12rem)]',
  3: 'text-[clamp(3.5rem,16vmin,9rem)]',
  4: 'text-[clamp(2.75rem,12vmin,7rem)]',
}

type Flash = { dir: 'up' | 'down'; seq: number }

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
  flash,
  scoreSize,
  onFlashEnd,
}: {
  team: Team
  index: number
  rank: number
  isLeader: boolean
  flash: Flash | undefined
  scoreSize: string
  onFlashEnd: (id: string) => void
}) {
  const accent = ACCENTS[index % ACCENTS.length]!
  const motion = flash
    ? flash.dir === 'up'
      ? 'animate-score-up motion-reduce:animate-none'
      : 'animate-score-down motion-reduce:animate-none'
    : ''

  return (
    <article
      key={`${team.id}:${flash?.seq ?? 0}`}
      onAnimationEnd={() => onFlashEnd(team.id)}
      className={`relative flex min-h-0 flex-col items-center justify-center overflow-hidden rounded-[1.5vmin] p-[2.5vmin] ${
        isLeader ? 'border-[0.6vmin] border-orange bg-orange/20' : `border-2 border-line border-t-[0.8vmin] ${accent.edge}`
      } ${motion}`}
    >
      <span
        aria-label={isLeader ? `Rank ${rank}, leader` : `Rank ${rank}`}
        className={`absolute top-[2.5vmin] left-[2.5vmin] flex aspect-square h-[clamp(2.5rem,7vmin,5rem)] items-center justify-center rounded-full font-display text-[clamp(1.25rem,4vmin,2.75rem)] font-extrabold ${accent.badge}`}
      >
        {rank}
        {isLeader ? <span aria-hidden="true">★</span> : null}
      </span>
      <div className="flex w-full min-w-0 flex-col items-center justify-center gap-[2vmin]">
        <h2 className="max-w-full text-center font-display text-[clamp(1.6rem,3.6vmin,2.5rem)] font-extrabold text-balance break-words text-ink">
          {team.name}
        </h2>
        <p
          className={`font-display font-extrabold leading-[0.9] tabular-nums ${
            isLeader ? 'scale-110 text-orange-deep' : 'text-blue'
          } ${scoreSize}`}
        >
          {team.score}
        </p>
      </div>
    </article>
  )
}

export default function Display() {
  const { title, teams } = useScoreboard()
  const top = leaderScore(teams)
  const [prevTeams, setPrevTeams] = useState(teams)
  const [flashes, setFlashes] = useState<Record<string, Flash>>({})
  const [cursorHidden, setCursorHidden] = useState(false)

  // Detect score changes while rendering, the React-blessed way to derive state
  // from new props: compare against the previous snapshot, then store it.
  if (prevTeams !== teams) {
    const before = new Map(prevTeams.map((team) => [team.id, team.score]))
    const changed = teams.filter(
      (team) => before.has(team.id) && before.get(team.id) !== team.score,
    )
    setPrevTeams(teams)
    if (changed.length > 0) {
      setFlashes((current) => {
        const next = { ...current }
        for (const team of changed) {
          next[team.id] = { dir: team.score > before.get(team.id)! ? 'up' : 'down', seq: (next[team.id]?.seq ?? 0) + 1 }
        }
        return next
      })
    }
  }

  // F or a double click toggles fullscreen. No visible button, per DESIGN.md.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'f' || event.metaKey || event.ctrlKey || event.altKey) return
      if (document.fullscreenElement === null) {
        void document.documentElement.requestFullscreen?.().catch(() => {})
      } else {
        void document.exitFullscreen?.().catch(() => {})
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Hide the pointer after two idle seconds so it is not projected on stage.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function wake() {
      setCursorHidden(false)
      clearTimeout(timer)
      timer = setTimeout(() => setCursorHidden(true), 2000)
    }
    wake()
    window.addEventListener('mousemove', wake)
    window.addEventListener('keydown', wake)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('mousemove', wake)
      window.removeEventListener('keydown', wake)
    }
  }, [])

  // Keep the screen awake. Silently does nothing where unsupported.
  useEffect(() => {
    const wakeLock = (navigator as Navigator & {
      wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> }
    }).wakeLock
    let sentinel: { release(): Promise<void> } | undefined
    let cancelled = false

    async function request() {
      try {
        const lock = await wakeLock?.request('screen')
        if (cancelled) {
          await lock?.release()
          return
        }
        sentinel = lock
      } catch {
        // Not available or blocked: the show goes on without it.
      }
    }

    void request()
    function onVisibility() {
      if (document.visibilityState === 'visible' && sentinel === undefined) void request()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      void sentinel?.release().catch(() => {})
    }
  }, [])

  function clearFlash(id: string) {
    setFlashes((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  if (teams.length === 0) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-[3vmin] bg-bg p-[4vmin] text-center font-body">
        <div className="flex w-full gap-[1vmin]" aria-hidden="true">
          {CONFETTI.map((color) => (
            <span key={color} className={`h-[1.5vmin] flex-1 rounded-full ${color}`} />
          ))}
        </div>
        <h1 className="font-display text-[clamp(2rem,5vmin,4.5rem)] font-extrabold text-blue">
          {title}
        </h1>
        <p className="font-display text-[clamp(1.5rem,3.5vmin,2.5rem)] font-bold text-ink">
          Waiting for the teams…
        </p>
      </main>
    )
  }

  const scoreSize = SCORE_SIZE[teams.length] ?? SCORE_SIZE[4]!

  return (
    <main
      onDoubleClick={() => {
        if (document.fullscreenElement === null) {
          void document.documentElement.requestFullscreen?.().catch(() => {})
        } else {
          void document.exitFullscreen?.().catch(() => {})
        }
      }}
      className={`flex h-dvh flex-col gap-[2.5vmin] overflow-hidden bg-bg p-[4vmin] font-body ${
        cursorHidden ? 'cursor-none' : ''
      }`}
    >
      <div className="flex gap-[1vmin]" aria-hidden="true">
        {CONFETTI.map((color) => (
          <span key={color} className={`h-[1.5vmin] flex-1 rounded-full ${color}`} />
        ))}
      </div>

      <h1 className="text-center font-display text-[clamp(2rem,5vmin,4.5rem)] font-extrabold text-blue">
        {title}
      </h1>

      <section className={`grid min-h-0 flex-1 gap-[2vmin] ${gridClass(teams.length)}`} aria-label="Scoreboard">
        {teams.map((team, index) => (
          <Card
            key={team.id}
            team={team}
            index={index}
            rank={rankOf(team, teams)}
            isLeader={top !== null && team.score === top}
            flash={flashes[team.id]}
            scoreSize={scoreSize}
            onFlashEnd={clearFlash}
          />
        ))}
      </section>
    </main>
  )
}
