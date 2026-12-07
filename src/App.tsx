import { useSyncExternalStore } from 'react'
import Operator from './pages/Operator'
import Display from './pages/Display'

const subscribeHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

const CONFETTI = ['bg-yellow', 'bg-pink', 'bg-green', 'bg-purple', 'bg-cyan', 'bg-coral', 'bg-orange', 'bg-blue']

const link =
  'flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-line bg-bg px-5 py-4 font-display text-xl font-extrabold text-blue hover:border-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue'

function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center gap-8 p-5 font-body text-ink">
      <div className="flex gap-[1vmin]" aria-hidden="true">
        {CONFETTI.map((color) => (
          <span key={color} className={`h-2 flex-1 rounded-full ${color}`} />
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold text-blue">
          Quiz Show Scoreboard
        </h1>
        <p className="font-body text-lg text-ink/80">
          Pick a window. The host runs the show, the audience watches the big screen.
        </p>
      </div>
      <nav className="flex flex-col gap-3" aria-label="Pages">
        <a className={link} href="#/operator">
          <span>Open operator page</span>
          <span aria-hidden="true" className="text-orange-deep">
            Host
          </span>
        </a>
        <a className={link} href="#/display">
          <span>Open audience page</span>
          <span aria-hidden="true" className="text-orange-deep">
            Big screen
          </span>
        </a>
      </nav>
    </main>
  )
}

export default function App() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash)
  switch (hash) {
    case '#/operator':
      return <Operator />
    case '#/display':
      return <Display />
    default:
      return <Home />
  }
}
