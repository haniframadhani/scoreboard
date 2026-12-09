import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { TrophyIcon, type TrophyIconHandle } from '@animateicons/react/lucide/trophy-icon'
import confetti from 'canvas-confetti'
import { useScoreboard, type Team, type Winner } from '../store'

/** One accent per creation slot, so a team keeps its color all show. */
const ACCENTS = [
  { bar: 'bg-yellow', badge: 'bg-yellow text-ink' },
  { bar: 'bg-pink', badge: 'bg-pink text-white' },
  { bar: 'bg-purple', badge: 'bg-purple text-white' },
  { bar: 'bg-cyan', badge: 'bg-cyan text-ink' },
] as const

const CONFETTI = ['bg-yellow', 'bg-pink', 'bg-green', 'bg-purple', 'bg-cyan', 'bg-coral', 'bg-orange', 'bg-blue']

/** The top strip uses only the two primary colors, alternating. */
const STRIP_COLORS = ['bg-orange', 'bg-blue'] as const
const STRIP_BARS = 8

/** The same party palette as CSS variables, for canvas-confetti. */
const PARTY_COLORS = [
  '--color-yellow',
  '--color-pink',
  '--color-green',
  '--color-purple',
  '--color-cyan',
  '--color-coral',
  '--color-orange',
  '--color-blue',
] as const

/** End-show celebration: five explosions, half a second apart. */
const PARTY_BURSTS = 5
const PARTY_BURST_MS = 500

const SCORE_SIZE: Record<number, string> = {
  1: 'text-[clamp(5rem,30vmin,20rem)]',
  2: 'text-[clamp(4rem,21vmin,16rem)]',
  3: 'text-[clamp(3.5rem,16vmin,13rem)]',
  4: 'text-[clamp(2.75rem,12.5vmin,14rem)]',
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

/** Ids of the leading teams; empty when every score is tied. */
function leaderIds(teams: Team[]): string[] {
  if (teams.length === 0) return []
  const top = Math.max(...teams.map((team) => team.score))
  const ids = teams.filter((team) => team.score === top).map((team) => team.id)
  return ids.length === teams.length ? [] : ids
}

function gridClass(count: number): string {
  if (count <= 1) return 'grid-cols-1'
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2'
  if (count === 3) return 'grid-cols-1 sm:grid-cols-3'
  return 'grid-cols-1 sm:grid-cols-2'
}

/**
 * The leader trophy loops forever. The package only plays a one-shot 0.8 s
 * animation, so re-trigger it when it ends; the icon itself stays still under
 * prefers-reduced-motion.
 */
function LeaderTrophy({ size = 16 }: { size?: number }) {
  const trophy = useRef<TrophyIconHandle>(null)

  useEffect(() => {
    const handle = trophy.current
    if (handle === null) return
    handle.startAnimation()
    const id = setInterval(() => handle.startAnimation(), 2000)
    return () => clearInterval(id)
  }, [])

  return <TrophyIcon ref={trophy} size={size} aria-hidden="true" className="shrink-0" />
}

/** The eight rounded bars across the top of every audience screen, in the two primary colors. */
function ConfettiStrip() {
  return (
    <div className="flex w-full gap-[1.4vmin]" aria-hidden="true">
      {Array.from({ length: STRIP_BARS }, (_, index) => (
        <span
          key={index}
          className={`h-[1.2vmin] flex-1 rounded-full ${STRIP_COLORS[index % STRIP_COLORS.length]}`}
        />
      ))}
    </div>
  )
}

type CardProps = {
  team: Team
  /** Creation index, so the team keeps its accent color. */
  slot: number
  rank: number
  isLeader: boolean
  flash: Flash | undefined
  scoreSize: string
  onFlashEnd: (id: string) => void
}

function Card({ team, slot, rank, isLeader, flash, scoreSize, onFlashEnd }: CardProps) {
  const accent = ACCENTS[slot % ACCENTS.length]!
  const motion = flash
    ? flash.dir === 'up'
      ? 'animate-score-up motion-reduce:animate-none'
      : 'animate-score-down motion-reduce:animate-none'
    : ''

  return (
    <article
      key={`${team.id}:${flash?.seq ?? 0}`}
      onAnimationEnd={() => onFlashEnd(team.id)}
      className={`relative flex h-full w-full min-h-0 flex-col items-center justify-center overflow-hidden rounded-[2.2vmin] border-2 p-[3vmin] ${
        isLeader ? 'border-orange bg-orange-tint' : 'border-line bg-bg'
      } ${motion}`}
    >
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-[1vmin] ${accent.bar}`} />

      {isLeader ? (
        <div
          aria-label={`Rank ${rank}, leader`}
          className="absolute top-[3.1vmin] left-[2.2vmin] inline-flex items-center gap-[0.8vmin] rounded-full bg-yellow px-[1.6vmin] py-[0.85vmin] font-body text-[clamp(0.7rem,1.45vmin,1.1rem)] leading-none font-extrabold tracking-wide text-ink"
        >
          <LeaderTrophy />
          1st · LEADER
        </div>
      ) : (
        <span
          aria-label={`Rank ${rank}`}
          className={`absolute top-[3.1vmin] left-[2.2vmin] flex size-[clamp(2.25rem,4.6vmin,3.5rem)] items-center justify-center rounded-full font-display text-[clamp(1.05rem,2.4vmin,1.9rem)] font-extrabold ${accent.badge}`}
        >
          {rank}
        </span>
      )}

      <div className="flex w-full min-w-0 flex-col items-center justify-center gap-[2.1vmin] pt-[3.3vmin]">
        <h2 className="max-w-full text-center font-display text-[clamp(1.5rem,3.9vmin,4.5rem)] leading-none font-extrabold break-words text-balance text-ink">
          {team.name}
        </h2>
        <p
          className={`font-display font-extrabold leading-[0.85] tabular-nums ${
            isLeader ? 'text-orange-deep' : 'text-blue'
          } ${scoreSize}`}
        >
          {team.score}
        </p>
      </div>
    </article>
  )
}

type Piece = { color: string; dx: number; dy: number; rot: number; delay: number; size: number }

function makePieces(): Piece[] {
  return Array.from({ length: 48 }, () => {
    const angle = Math.random() * Math.PI * 2
    const distance = 26 + Math.random() * 34
    return {
      color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)]!,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance - 12,
      rot: (Math.random() - 0.5) * 720,
      delay: Math.random() * 140,
      size: 8 + Math.random() * 8,
    }
  })
}

/** Confetti burst shown when the leader changes. Gone after about 1.4 s. */
function LeaderBurst() {
  const [pieces] = useState(makePieces)
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden"
    >
      {pieces.map((piece, index) => (
        <span
          key={index}
          className={`absolute top-[45%] left-1/2 animate-confetti rounded-[2px] opacity-0 ${piece.color}`}
          style={{
            width: `${piece.size}px`,
            height: `${piece.size * 0.5}px`,
            animationDelay: `${piece.delay}ms`,
            '--dx': `${piece.dx.toFixed(1)}vmin`,
            '--dy': `${piece.dy.toFixed(1)}vmin`,
            '--rot': `${Math.round(piece.rot)}deg`,
          } as CSSProperties}
        />
      ))}
    </div>
  )
}

/** Full-screen result at the end of the show. The host returns with the operator button. */
function WinnerScreen({ title, winner }: { title: string; winner: Winner }) {
  return (
    <div className="relative z-10 flex h-full min-h-0 flex-col">
      <ConfettiStrip />

      <h1 className="mt-[2.5vmin] text-center font-display text-[clamp(2rem,5.4vmin,6rem)] leading-none font-extrabold text-blue">
        {title}
      </h1>

      <div className="flex min-h-0 flex-1 animate-winner-pop flex-col items-center justify-center gap-[2.4vmin] text-center motion-reduce:animate-none">
        <div className="inline-flex items-center gap-[1.2vmin] rounded-full bg-yellow px-[2.6vmin] py-[1.15vmin] font-body text-[clamp(0.85rem,2vmin,1.6rem)] leading-none font-extrabold tracking-[0.28em] text-ink">
          <LeaderTrophy size={22} />
          WINNER
        </div>
        <p className="max-w-full font-display text-[clamp(3rem,11vmin,12rem)] leading-[0.9] font-extrabold break-words text-balance text-ink">
          {winner.name}
        </p>
        <div className="flex flex-col items-center gap-[0.8vmin]">
          <span className="font-body text-[clamp(0.85rem,1.9vmin,1.5rem)] font-extrabold tracking-[0.32em] text-muted uppercase">
            Final score
          </span>
          <p className="font-display text-[clamp(5rem,23vmin,18rem)] leading-[0.78] font-extrabold tabular-nums text-orange-deep">
            {winner.score}
          </p>
        </div>
      </div>

      <p className="text-center font-body text-[clamp(0.85rem,1.8vmin,1.4rem)] font-bold text-muted">
        That’s the show! Thanks for playing.
      </p>
    </div>
  )
}

function toggleFullscreen() {
  if (document.fullscreenElement === null) {
    void document.documentElement.requestFullscreen?.().catch(() => {})
  } else {
    void document.exitFullscreen?.().catch(() => {})
  }
}

export default function Display() {
  const { title, teams, sortByRank, winner } = useScoreboard()
  const top = leaderScore(teams)
  const [prevTeams, setPrevTeams] = useState(teams)
  const [flashes, setFlashes] = useState<Record<string, Flash>>({})
  const [burst, setBurst] = useState(0)
  const [cursorHidden, setCursorHidden] = useState(false)

  // Nodes of the score cards, for the FLIP animation when the grid order changes.
  const cardNodes = useRef(new Map<string, HTMLDivElement>())
  const lastRects = useRef(new Map<string, DOMRect>())

  function registerCard(id: string, node: HTMLDivElement | null) {
    if (node === null) cardNodes.current.delete(id)
    else cardNodes.current.set(id, node)
  }

  // Detect score changes while rendering, the React-blessed way to derive state
  // from new props: compare against the previous snapshot, then store it.
  if (prevTeams !== teams) {
    const before = new Map(prevTeams.map((team) => [team.id, team.score]))
    const changed = teams.filter(
      (team) => before.has(team.id) && before.get(team.id) !== team.score,
    )
    if (changed.length > 0) {
      const previousLeaders = leaderIds(prevTeams)
      const nextLeaders = leaderIds(teams)
      const leaderChanged =
        nextLeaders.length > 0 &&
        (previousLeaders.length !== nextLeaders.length ||
          previousLeaders.some((id) => !nextLeaders.includes(id)))
      if (leaderChanged) setBurst((count) => count + 1)
      setFlashes((current) => {
        const next = { ...current }
        for (const team of changed) {
          const previousScore = before.get(team.id)
          if (previousScore === undefined) continue
          next[team.id] = {
            dir: team.score > previousScore ? 'up' : 'down',
            seq: (next[team.id]?.seq ?? 0) + 1,
          }
        }
        return next
      })
    }
    setPrevTeams(teams)
  }

  // F or a double click toggles fullscreen. No visible button, per DESIGN.md.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'f' || event.metaKey || event.ctrlKey || event.altKey) return
      toggleFullscreen()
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

  // Load both bundled sounds lazily so a missing file cannot break the page.
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const partyAudioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const chime = new Audio(`${import.meta.env.BASE_URL}sounds/leader-change.wav`)
    chime.preload = 'auto'
    chime.volume = 0.45
    const party = new Audio(`${import.meta.env.BASE_URL}sounds/confetti.mp3`)
    party.preload = 'auto'
    party.volume = 0.6

    // Browsers may block audio until this window has had a gesture. Arm both
    // players with a silent play so the first real celebration is not lost.
    let unlocked = false
    function unlock() {
      if (unlocked) return
      unlocked = true
      for (const audio of [chime, party]) {
        if (!audio.paused) continue
        audio.muted = true
        void audio
          .play()
          .then(() => {
            audio.pause()
            audio.currentTime = 0
          })
          .catch(() => {})
          .finally(() => {
            audio.muted = false
          })
      }
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    audioRef.current = chime
    partyAudioRef.current = party
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      chime.pause()
      party.pause()
      audioRef.current = null
      partyAudioRef.current = null
    }
  }, [])

  // Play the chime and clear the burst state.
  useEffect(() => {
    if (burst === 0) return
    const audio = audioRef.current
    if (audio !== null) {
      audio.currentTime = 0
      void audio.play().catch(() => {})
    }
    const timer = setTimeout(() => setBurst(0), 1700)
    return () => clearTimeout(timer)
  }, [burst])

  // End show: five canvas-confetti explosions, half a second apart, with the
  // pop sound restarted on each one. The canvas is cleared on the way back.
  const winnerId = winner?.id ?? null
  useEffect(() => {
    const audio = partyAudioRef.current
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const styles = getComputedStyle(document.documentElement)
    const colors = PARTY_COLORS.map((name) => styles.getPropertyValue(name).trim()).filter(
      (color) => color !== '',
    )

    function burst() {
      if (!reduceMotion) {
        void confetti({
          particleCount: 150,
          spread: 360,
          origin: { x: Math.random(), y: Math.random() - 0.2 },
          colors,
          disableForReducedMotion: true,
          zIndex: 60,
        })
        // The library's canvas is decoration, not content.
        document.querySelector('canvas')?.setAttribute('aria-hidden', 'true')
      }
      if (audio !== null) {
        audio.currentTime = 0
        void audio.play().catch(() => {})
      }
    }

    let interval: ReturnType<typeof setInterval> | undefined

    if (winnerId === null) {
      if (audio !== null) {
        audio.pause()
        audio.currentTime = 0
      }
    } else {
      burst()
      // Under reduced motion the screen still gets one sound, but no movement.
      if (!reduceMotion) {
        let count = 1
        interval = setInterval(() => {
          if (count >= PARTY_BURSTS) {
            clearInterval(interval)
            interval = undefined
            return
          }
          burst()
          count += 1
        }, PARTY_BURST_MS)
      }
    }

    return () => {
      if (interval !== undefined) clearInterval(interval)
      confetti.reset()
      if (audio !== null) {
        audio.pause()
        audio.currentTime = 0
      }
    }
  }, [winnerId])

  // Move cards that change position (for example when sorting by rank).
  // FLIP: start from the old position, transition to the new one.
  useLayoutEffect(() => {
    const next = new Map<string, DOMRect>()
    for (const [id, node] of cardNodes.current) {
      next.set(id, node.getBoundingClientRect())
    }
    const previous = lastRects.current
    if (previous.size > 0) {
      let reduceMotion = false
      if (typeof window.matchMedia === 'function') {
        reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      }
      if (!reduceMotion) {
        for (const [id, rect] of next) {
          const oldRect = previous.get(id)
          const node = cardNodes.current.get(id)
          if (oldRect === undefined || node === undefined) continue
          const dx = oldRect.left - rect.left
          const dy = oldRect.top - rect.top
          if (dx === 0 && dy === 0) continue
          node.animate(
            [
              { transform: `translate(${dx}px, ${dy}px)` },
              { transform: 'none' },
            ],
            { duration: 520, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          )
        }
      }
    }
    lastRects.current = next
  })

  function clearFlash(id: string) {
    setFlashes((current) => {
      if (!(id in current)) return current
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  // The end-show result takes the whole screen; the host returns from the operator page.
  if (winner !== null) {
    return (
      <main
        onDoubleClick={toggleFullscreen}
        className={`h-dvh overflow-hidden bg-bg px-[4.8vmin] pt-[3.2vmin] pb-[3.2vmin] font-body ${
          cursorHidden ? 'cursor-none' : ''
        }`}
      >
        <WinnerScreen title={title} winner={winner} />
      </main>
    )
  }

  if (teams.length === 0) {
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-[3vmin] overflow-hidden bg-bg px-[4.8vmin] pt-[3.2vmin] pb-[3.2vmin] text-center font-body">
        <ConfettiStrip />
        <h1 className="font-display text-[clamp(2rem,6.2vmin,6rem)] leading-none font-extrabold text-blue">
          {title}
        </h1>
        <p className="font-display text-[clamp(1.5rem,3.5vmin,2.5rem)] font-bold text-ink">
          Waiting for the teams…
        </p>
      </main>
    )
  }

  const scoreSize = SCORE_SIZE[teams.length] ?? SCORE_SIZE[4]!
  // Sorted copy for display; the stored order and colors never change.
  const ordered = sortByRank ? [...teams].sort((a, b) => b.score - a.score) : teams
  const slots = new Map(teams.map((team, index) => [team.id, index] as const))

  return (
    <main
      onDoubleClick={toggleFullscreen}
      className={`flex h-dvh flex-col overflow-hidden bg-bg px-[4.8vmin] pt-[3.2vmin] pb-[3.2vmin] font-body ${
        cursorHidden ? 'cursor-none' : ''
      }`}
    >
      <ConfettiStrip />

      <h1 className="mt-[2.5vmin] text-center font-display text-[clamp(2rem,5.4vmin,6rem)] leading-none font-extrabold text-blue">
        {title}
      </h1>

      <section
        className={`mt-[2.9vmin] grid min-h-0 flex-1 gap-x-[2.8vmin] gap-y-[2.35vmin] ${gridClass(teams.length)}`}
        aria-label="Scoreboard"
      >
        {ordered.map((team) => (
          <div key={team.id} ref={(node) => registerCard(team.id, node)} className="flex min-h-0">
            <Card
              team={team}
              slot={slots.get(team.id) ?? 0}
              rank={rankOf(team, teams)}
              isLeader={top !== null && team.score === top}
              flash={flashes[team.id]}
              scoreSize={scoreSize}
              onFlashEnd={clearFlash}
            />
          </div>
        ))}
      </section>

      {burst > 0 ? <LeaderBurst key={burst} /> : null}
    </main>
  )
}
