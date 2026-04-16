'use client'
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

export default function JoinGamePage() {
  const params = useParams()
  const router = useRouter()
  const gameCode = (params.gameCode as string).toUpperCase()

  const [gameName, setGameName] = useState<string | null>(null)
  const [playerCount, setPlayerCount] = useState(0)
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // Check if already joined
    const savedId = localStorage.getItem(`player_${gameCode}`)
    if (savedId) {
      router.replace(`/play/${gameCode}/${savedId}`)
      return
    }
    // Load game info
    fetch(`/api/games/${gameCode}`)
      .then(r => r.json())
      .then(game => {
        if (game.error) { setError('Game not found. Check the code and try again.'); setLoading(false); return }
        setGameName(game.name)
        return fetch(`/api/games/${gameCode}/players`)
      })
      .then(r => r?.json())
      .then(players => { if (players) setPlayerCount(players.length) })
      .catch(() => setError('Could not load game.'))
      .finally(() => setLoading(false))
  }, [gameCode, router])

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (\!name.trim()) return
    setJoining(true); setError('')
    try {
      const res = await fetch(`/api/games/${gameCode}/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      const data = await res.json()
      if (\!res.ok) throw new Error(data.error || 'Failed to join')
      localStorage.setItem(`player_${gameCode}`, data.id)
      router.push(`/play/${gameCode}/${data.id}`)
    } catch (err: any) {
      setError(err.message)
      setJoining(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="font-serif text-xl text-[#c9a84c] animate-gold-glow">Finding game…</p>
    </div>
  )

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md animate-fade-in">
        <Link href="/" className="text-[#5a6272] text-sm hover:text-[#c9a84c] transition-colors mb-8 inline-block">← Back</Link>

        {error ? (
          <div className="text-center">
            <p className="font-serif text-3xl text-[#c0392b] mb-4">Game Not Found</p>
            <p className="text-[#9aa3b2] mb-6">{error}</p>
            <Link href="/join" className="btn-ghost">Try Another Code</Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <p className="text-[#5a6272] text-xs uppercase tracking-widest mb-2">You have been invited to</p>
              <h1 className="font-serif text-4xl text-[#c9a84c] mb-1">{gameName}</h1>
              <p className="text-[#5a6272] text-sm">{playerCount} player{playerCount \!== 1 ? 's' : ''} already joined</p>
            </div>
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-widest text-[#5a6272] mb-2">Your Name</label>
                <input type="text" className="council-input" placeholder="How shall the Council know you?" autoFocus
                  value={name} onChange={e => setName(e.target.value)} required maxLength={30} />
              </div>
              {error && <p className="text-[#f87171] text-sm">{error}</p>}
              <button type="submit" className="btn-gold w-full py-4 text-lg" disabled={joining || \!name.trim()}>
                {joining ? 'Joining…' : 'Take Your Seat'}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  )
}
