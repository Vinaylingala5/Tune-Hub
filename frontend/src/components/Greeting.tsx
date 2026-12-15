import { useState } from 'react'
import { useAuth } from '../auth'

function greeting(hour: number): string {
  if (hour < 5) return 'Good Night'
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  if (hour < 22) return 'Good Evening'
  return 'Good Night'
}

const LINES = {
  user: 'What do you want to hear today?',
  artist: 'Ready to share something new?',
  admin: 'Here is how TuneHub is doing.',
} as const

/** Hero card at the top of each home page: time-of-day greeting with the user's first name. */
export default function Greeting({ line }: { line?: string }) {
  const { user } = useAuth()
  const [now] = useState(() => new Date())
  if (!user) return null
  const first = user.name.trim().split(/\s+/)[0] ?? ''
  const name = first.charAt(0).toUpperCase() + first.slice(1)
  return (
    <section className="hero" aria-label="Greeting">
      <div className="hero-text">
        <span className="hero-kicker">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
        <h1>{greeting(now.getHours())} {name}!</h1>
        <p>{line ?? LINES[user.role]}</p>
      </div>
      <span className="hero-note" aria-hidden>♪</span>
    </section>
  )
}
