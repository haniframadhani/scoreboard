import { useSyncExternalStore } from 'react'
import Operator from './pages/Operator'
import Display from './pages/Display'

const subscribeHash = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function Home() {
  return (
    <main className="page">
      <h1>Quiz Show Scoreboard</h1>
      <nav>
        <a href="#/operator">Operator page</a>
        <a href="#/display">Audience page</a>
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
