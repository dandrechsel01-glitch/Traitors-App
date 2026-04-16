'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function JoinPage() {
  const [code, setCode] = useState('')
  const router = useRouter()

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault()
    if (code.trim()) {
      router.push(`/join/${code.trim().toUpperCase()}`)
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md animate-fade-in">
        <Link href="/" className="text-[#5a6272] text-sm hover:text-[#c9a84c] transition-colors mb-8 inline-block">
          ← Back
        </Link>
        <h1 className="font-serif text-4xl text-[#c9a84c] mb-2">Join Game</h1>
        <p className="text-[#9aa3b2] text-sm mb-8">Enter the game code shared by your Moderator.</p>
        <form onSubmit={handleJoin} className="space-y-4">
          <input
            type="text"
            className="council-input text-center text-2xl uppercase tracking-widest font-serif"
            placeholder="WOLF42"
            value={code}
            onChange={e => setCode(e.target.value.toUpperCase())}
            maxLength={6}
            autoFocus
          />
          <button type="submit" className="btn-gold w-full" disabled={code.length < 4}>
            Enter the Council
          </button>
        </form>
      </div>
    </main>
  )
}
