'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function CreatePage() {
  const router = useRouter()
  const [form, setForm] = useState({
    gameName: '',
    moderatorName: '',
    password: '',
    confirmPassword: '',
    specialRoles: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (form.password \!== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (form.password.length < 4) {
      setError('Password must be at least 4 characters.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.gameName,
          createdBy: form.moderatorName,
          password: form.password,
          specialRolesEnabled: form.specialRoles,
        }),
      })
      const data = await res.json()
      if (\!res.ok) throw new Error(data.error || 'Failed to create game')
      // Store moderator password locally
      localStorage.setItem(`gm_password_${data.code}`, form.password)
      router.push(`/gm/${data.code}`)
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md animate-fade-in">
        <Link href="/" className="text-[#5a6272] text-sm hover:text-[#c9a84c] transition-colors mb-8 inline-block">
          ← Back
        </Link>
        <h1 className="font-serif text-4xl text-[#c9a84c] mb-2">Convene the Council</h1>
        <p className="text-[#9aa3b2] text-sm mb-8">Create a new game and invite your players.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-widest text-[#5a6272] mb-2">Game Name</label>
            <input
              type="text"
              className="council-input"
              placeholder="e.g. The Highland Council"
              value={form.gameName}
              onChange={e => setForm(f => ({ ...f, gameName: e.target.value }))}
              required
              maxLength={50}
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-[#5a6272] mb-2">Your Name (Moderator)</label>
            <input
              type="text"
              className="council-input"
              placeholder="e.g. The Moderator"
              value={form.moderatorName}
              onChange={e => setForm(f => ({ ...f, moderatorName: e.target.value }))}
              required
              maxLength={30}
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-[#5a6272] mb-2">Moderator Password</label>
            <input
              type="password"
              className="council-input"
              placeholder="Used to access GM dashboard"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-[#5a6272] mb-2">Confirm Password</label>
            <input
              type="password"
              className="council-input"
              placeholder="Repeat password"
              value={form.confirmPassword}
              onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
              required
            />
          </div>

          <div className="flex items-center gap-3 council-card p-4">
            <input
              type="checkbox"
              id="specialRoles"
              className="w-4 h-4 accent-[#c9a84c]"
              checked={form.specialRoles}
              onChange={e => setForm(f => ({ ...f, specialRoles: e.target.checked }))}
            />
            <div>
              <label htmlFor="specialRoles" className="text-[#c8d0dc] text-sm font-medium cursor-pointer">
                Enable Special Roles
              </label>
              <p className="text-[#5a6272] text-xs mt-1">Adds Detective and Shield roles for Faithfuls</p>
            </div>
          </div>

          {error && (
            <div className="bg-[#3a1a1a] border border-[#8b1a1a] rounded-lg p-3 text-[#f87171] text-sm">
              {error}
            </div>
          )}

          <button type="submit" className="btn-gold w-full py-4 text-lg" disabled={loading}>
            {loading ? 'Convening...' : 'Convene the Council'}
          </button>
        </form>
      </div>
    </main>
  )
}
