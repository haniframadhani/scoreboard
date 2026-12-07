import { useSyncExternalStore } from 'react'
import Operator from './pages/Operator'
import Display from './pages/Display'

const subscribeHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

const page = 'flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center'

function Home() {
  return (
    <main className={page}>
      <h1 className="font-display text-4xl font-extrabold">Quiz Show Scoreboard</h1>
      <nav className="flex flex-col gap-3">
        <a className="font-bold text-blue" href="#/operator">Operator page</a>
        <a className="font-bold text-blue" href="#/display">Audience page</a>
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