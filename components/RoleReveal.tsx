'use client'
import { useState, useEffect } from 'react'

interface RoleRevealProps {
  role: 'faithful' | 'traitor'
  playerName: string
  traitorNames?: string[]
  specialRole?: string | null
  onDismiss: () => void
}

export default function RoleReveal({ role, playerName, traitorNames, specialRole, onDismiss }: RoleRevealProps) {
  const [showDismiss, setShowDismiss] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Trigger fade-in
    const t1 = setTimeout(() => setVisible(true), 100)
    const t2 = setTimeout(() => setShowDismiss(true), 3000)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [])

  const isTraitor = role === 'traitor'

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'} ${isTraitor ? 'traitor-tint' : 'faithful-tint'}`}
      style={{ backdropFilter: 'blur(0px)' }}
    >
      {/* Background gradient overlay */}
      <div className={`absolute inset-0 ${isTraitor ? 'bg-gradient-radial-traitor' : 'bg-gradient-radial-faithful'}`} />

      <div className="relative z-10 text-center px-6 max-w-lg w-full animate-reveal">
        {/* Welcome */}
        <p className="text-[#5a6272] text-sm uppercase tracking-widest mb-8 font-sans">
          Welcome to The Council, {playerName}
        </p>

        {/* Role label */}
        <p className="text-[#9aa3b2] text-base uppercase tracking-[0.4em] mb-4 font-sans">
          You are a
        </p>

        {/* Role name */}
        <h1
          className={`font-serif text-6xl md:text-8xl font-black uppercase tracking-wide mb-6 ${
            isTraitor ? 'text-[#c0392b] animate-glow-pulse' : 'text-[#c9a84c] animate-gold-glow'
          }`}
        >
          {role}
        </h1>

        {/* Divider */}
        <div className="divider-gold mb-8" />

        {/* Special role badge */}
        {specialRole && (
          <div className="mb-6">
            <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold uppercase tracking-widest border ${
              specialRole === 'detective'
                ? 'bg-purple-900/30 text-purple-300 border-purple-500/30'
                : 'bg-blue-900/30 text-blue-300 border-blue-500/30'
            }`}>
              {specialRole === 'detective' ? '🔍 Detective' : '🛡️ Shield'}
            </span>
            <p className="text-[#9aa3b2] text-sm mt-2">
              {specialRole === 'detective'
                ? 'Once per game, you may request an investigation — submit a name and the Moderator will reveal their true allegiance.'
                : 'You are protected from one night murder. If targeted, the Moderator may block the kill.'}
            </p>
          </div>
        )}

        {/* Role description */}
        {isTraitor ? (
          <div>
            <p className="text-[#e8c96b] font-serif text-xl mb-4 italic">
              "Deceive. Corrupt. Survive."
            </p>
            <p className="text-[#9aa3b2] text-sm leading-relaxed mb-6">
              Each night, you and your fellow Traitors will vote to murder a Faithful.
              Blend in. Cast suspicion on the innocent. Survive until the end.
            </p>
            {traitorNames && traitorNames.length > 0 && (
              <div className="council-card p-4 mb-6">
                <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-3">Your fellow Traitors</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {traitorNames.map(name => (
                    <span key={name} className="role-badge-traitor">{name}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <p className="text-[#c9a84c] font-serif text-xl mb-4 italic">
              "Trust no one. Question everything."
            </p>
            <p className="text-[#9aa3b2] text-sm leading-relaxed mb-6">
              Traitors walk among you. Each day, the Council must vote to banish one player.
              Find the Traitors before they eliminate all the Faithfuls.
            </p>
          </div>
        )}

        {/* Dismiss button */}
        <div className={`transition-opacity duration-500 ${showDismiss ? 'opacity-100' : 'opacity-0'}`}>
          <button
            onClick={onDismiss}
            disabled={\!showDismiss}
            className="btn-gold w-full"
          >
            I understand my role
          </button>
        </div>
      </div>
    </div>
  )
}
