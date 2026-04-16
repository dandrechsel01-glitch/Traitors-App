'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import CountdownTimer from '@/components/CountdownTimer'
import RoleReveal from '@/components/RoleReveal'
import VoteTally from '@/components/VoteTally'
import { getNextDeadline } from '@/lib/schedule'
import type { Game, Player, Announcement, Vote } from '@/lib/types'

export default function PlayPage() {
  const params = useParams()
  const gameCode = (params.gameCode as string).toUpperCase()
  const playerId = params.playerId as string

  const [game, setGame] = useState<Game | null>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  const [allPlayers, setAllPlayers] = useState<Player[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [banishVotes, setBanishVotes] = useState<Vote[]>([])
  const [murderVotes, setMurderVotes] = useState<Vote[]>([])
  const [showRoleReveal, setShowRoleReveal] = useState(false)
  const [selectedTarget, setSelectedTarget] = useState<string>('')
  const [hasVoted, setHasVoted] = useState(false)
  const [hasMurderVoted, setHasMurderVoted] = useState(false)
  const [submittingVote, setSubmittingVote] = useState(false)
  const [voteError, setVoteError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [confessionalText, setConfessionalText] = useState('')
  const [confessionalSent, setConfessionalSent] = useState(false)
  const [showConfessional, setShowConfessional] = useState(false)
  const [roleChangeNotif, setRoleChangeNotif] = useState<string | null>(null)
  const prevRoleRef = useRef<string | null>(null)
  const prevRoleAssignedRef = useRef<boolean>(false)

  const loadData = useCallback(async () => {
    try {
      const [gameRes, playerRes] = await Promise.all([
        fetch(`/api/games/${gameCode}`),
        fetch(`/api/players/${playerId}`),
      ])
      if (\!gameRes.ok) throw new Error('Game not found')
      if (\!playerRes.ok) throw new Error('Player not found')
      const gameData: Game = await gameRes.json()
      const playerData: Player = await playerRes.json()

      // Detect role change mid-game
      if (
        prevRoleRef.current \!== null &&
        prevRoleRef.current \!== playerData.role &&
        playerData.role_assigned
      ) {
        setRoleChangeNotif(playerData.role)
      }
      prevRoleRef.current = playerData.role

      // Detect initial role assignment (lobby -> roles assigned)
      const seenKey = `role_seen_${playerId}`
      if (playerData.role_assigned && \!prevRoleAssignedRef.current && \!localStorage.getItem(seenKey)) {
        setShowRoleReveal(true)
      }
      prevRoleAssignedRef.current = playerData.role_assigned

      setGame(gameData)
      setPlayer(playerData)

      const playersRes = await fetch(`/api/games/${gameCode}/players`)
      const playersData: Player[] = await playersRes.json()
      setAllPlayers(playersData)

      const annRes = await fetch(`/api/announcements?gameId=${gameData.id}`)
      const annData: Announcement[] = await annRes.json()
      setAnnouncements(annData)

      // Load banishment votes for current round
      const bvRes = await fetch(`/api/votes?gameId=${gameData.id}&round=${gameData.round_number}&voteType=banishment`)
      const bvData: Vote[] = await bvRes.json()
      setBanishVotes(bvData)
      const myBanishVote = bvData.find(v => v.voter_id === playerId)
      if (myBanishVote) { setHasVoted(true); setSelectedTarget(myBanishVote.target_id) }

      // Load murder votes (only relevant for traitors)
      if (playerData.role === 'traitor') {
        const mvRes = await fetch(`/api/votes?gameId=${gameData.id}&round=${gameData.round_number}&voteType=murder`)
        const mvData: Vote[] = await mvRes.json()
        setMurderVotes(mvData)
        setHasMurderVoted(mvData.some(v => v.voter_id === playerId))
      }

      setLoading(false)
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
  }, [gameCode, playerId])

  useEffect(() => {
    // Restore playerId to localStorage on mount
    localStorage.setItem(`player_${gameCode}`, playerId)
    loadData()
  }, [loadData, gameCode, playerId])

  // Supabase Realtime
  useEffect(() => {
    if (\!game?.id) return
    const channel = supabase
      .channel(`play_${game.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'games', filter: `id=eq.${game.id}` },
        payload => setGame(payload.new as Game))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `game_id=eq.${game.id}` },
        payload => {
          const updated = payload.new as Player
          if (updated.id === playerId) {
            // Check for role change
            if (prevRoleRef.current && prevRoleRef.current \!== updated.role) {
              setRoleChangeNotif(updated.role)
              localStorage.removeItem(`role_seen_${playerId}`)
            }
            prevRoleRef.current = updated.role
            setPlayer(updated)
          }
          setAllPlayers(prev => prev.map(p => p.id === updated.id ? updated : p))
        })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements', filter: `game_id=eq.${game.id}` },
        payload => setAnnouncements(prev => [payload.new as Announcement, ...prev]))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `game_id=eq.${game.id}` },
        () => loadData())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [game?.id, playerId, loadData])

  const dismissRoleReveal = () => {
    localStorage.setItem(`role_seen_${playerId}`, '1')
    setShowRoleReveal(false)
    setRoleChangeNotif(null)
  }

  const submitBanishVote = async () => {
    if (\!selectedTarget || \!game || \!player || hasVoted) return
    setSubmittingVote(true); setVoteError('')
    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: game.id, round: game.round_number, voterId: playerId, targetId: selectedTarget, voteType: 'banishment', isPublic: true }),
      })
      if (\!res.ok) throw new Error('Vote failed')
      setHasVoted(true)
    } catch (err: any) { setVoteError(err.message) }
    setSubmittingVote(false)
  }

  const submitMurderVote = async (targetId: string) => {
    if (\!game || \!player || hasMurderVoted) return
    setSubmittingVote(true); setVoteError('')
    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: game.id, round: game.round_number, voterId: playerId, targetId, voteType: 'murder', isPublic: false }),
      })
      if (\!res.ok) throw new Error('Vote failed')
      setHasMurderVoted(true)
    } catch (err: any) { setVoteError(err.message) }
    setSubmittingVote(false)
  }

  const submitConfessional = async () => {
    if (\!confessionalText.trim() || \!game) return
    await fetch('/api/confessionals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: game.id, playerId, round: game.round_number, content: confessionalText }),
    })
    setConfessionalSent(true); setConfessionalText('')
    setTimeout(() => setConfessionalSent(false), 4000)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="font-serif text-2xl text-[#c9a84c] animate-gold-glow">The Council awaits…</p>
    </div>
  )

  if (error || \!game || \!player) return (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <p className="font-serif text-3xl text-[#c0392b] mb-3">Something went wrong</p>
        <p className="text-[#9aa3b2]">{error || 'Unknown error'}</p>
        <a href="/" className="btn-ghost mt-6 inline-block">Return home</a>
      </div>
    </div>
  )

  const isTraitor = player.role === 'traitor'
  const isBanished = \!player.is_alive
  const traitorPlayers = allPlayers.filter(p => p.role === 'traitor')
  const alivePlayers = allPlayers.filter(p => p.is_alive)
  const aliveFaithfuls = allPlayers.filter(p => p.role \!== 'traitor' && p.is_alive)

  const banishVoteDisplay = banishVotes.map(v => ({
    voterName: allPlayers.find(p => p.id === v.voter_id)?.name ?? '?',
    targetName: allPlayers.find(p => p.id === v.target_id)?.name ?? '?',
  }))

  const phaseBadge: Record<string, string> = {
    lobby: 'phase-lobby', night: 'phase-night', day: 'phase-day', vote: 'phase-vote', ended: 'phase-ended',
  }

  const bgTint = player.role_assigned ? (isTraitor ? 'traitor-tint' : 'faithful-tint') : ''

  return (
    <div className={`min-h-screen ${bgTint}`}>

      {/* === ROLE REVEAL OVERLAY === */}
      {(showRoleReveal || roleChangeNotif) && player.role_assigned && (
        <RoleReveal
          role={player.role as 'faithful' | 'traitor'}
          playerName={player.name}
          traitorNames={isTraitor ? traitorPlayers.filter(t => t.id \!== playerId).map(t => t.name) : undefined}
          specialRole={player.special_role}
          onDismiss={dismissRoleReveal}
        />
      )}

      {/* === HEADER === */}
      <header className="border-b border-[#2a2a3a] sticky top-0 z-30 bg-[#0d0d0f]/90 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-serif text-lg text-[#c9a84c] truncate">{game.name}</h1>
            <p className="text-xs text-[#5a6272]">{player.name} · Round {game.round_number}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {player.role_assigned && (
              <span className={isTraitor ? 'role-badge-traitor' : 'role-badge-faithful'}>
                {player.role}{player.special_role ? ` · ${player.special_role}` : ''}
              </span>
            )}
            <span className={`phase-badge ${phaseBadge[game.phase] ?? 'phase-lobby'}`}>{game.phase}</span>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-5">

        {/* Spectator banner */}
        {isBanished && (
          <div className="council-card p-4 text-center border border-[#5a6272]/30">
            <p className="font-serif text-lg text-[#9aa3b2]">You have been removed from the Council</p>
            <p className="text-[#5a6272] text-sm mt-1">Watching as a spectator.</p>
          </div>
        )}

        {/* ======== LOBBY ======== */}
        {game.phase === 'lobby' && (
          <div className="text-center space-y-6 py-10 animate-fade-in">
            <p className="text-[#5a6272] text-xs uppercase tracking-widest">Waiting Room</p>
            <h2 className="font-serif text-5xl text-[#c9a84c] animate-gold-glow">The Council Gathers</h2>
            <p className="text-[#9aa3b2]">The Moderator will begin when everyone has joined.</p>
            <div className="council-card p-5">
              <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-3">Players Joined ({allPlayers.length})</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {allPlayers.map(p => (
                  <span key={p.id} className={`px-3 py-1 rounded-full text-sm border ${p.id === playerId ? 'border-[#c9a84c] text-[#c9a84c]' : 'border-[#2a2a3a] text-[#9aa3b2]'}`}>
                    {p.name}{p.id === playerId ? ' (you)' : ''}
                  </span>
                ))}
              </div>
            </div>
            <p className="text-[#5a6272] text-sm">Invite link: <span className="text-[#c9a84c] font-mono">/join/{gameCode}</span></p>
          </div>
        )}

        {/* ======== NIGHT ======== */}
        {game.phase === 'night' && (
          <div className="space-y-5 animate-fade-in">
            <div className="text-center py-4">
              <p className="text-[#5a6272] text-xs uppercase tracking-widest mb-1">Round {game.round_number}</p>
              <h2 className="font-serif text-4xl text-purple-400 mb-4">Night Falls</h2>
              <CountdownTimer targetDate={getNextDeadline('night')} label="Day phase begins in" />
            </div>

            {\!isBanished && isTraitor && (
              <div className="space-y-4">
                <div className="council-card p-5">
                  <h3 className="font-serif text-lg text-[#c0392b] mb-1">Choose Your Victim</h3>
                  <p className="text-[#5a6272] text-sm mb-4">Vote to eliminate a Faithful. Your vote is secret.</p>
                  {game.skip_murder ? (
                    <p className="text-[#9aa3b2] text-sm italic text-center py-3">The Moderator has skipped murder this round.</p>
                  ) : hasMurderVoted ? (
                    <div className="text-center py-3">
                      <p className="text-[#c9a84c] font-serif text-lg">Murder vote cast.</p>
                      <p className="text-[#5a6272] text-sm mt-1">Await the morning announcement.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {aliveFaithfuls.map(p => (
                        <button key={p.id} onClick={() => submitMurderVote(p.id)} disabled={submittingVote}
                          className="w-full text-left p-4 rounded-lg border border-[#2a2a3a] hover:border-[#c0392b] hover:bg-[#3a1a1a]/30 transition-all text-[#c8d0dc] font-medium disabled:opacity-50">
                          {p.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="council-card p-4">
                  <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-2">Your Fellow Traitors</p>
                  <div className="flex flex-wrap gap-2">
                    {traitorPlayers.map(t => (
                      <span key={t.id} className="role-badge-traitor">{t.name}{t.id === playerId ? ' (you)' : ''}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {\!isBanished && \!isTraitor && (
              <div className="council-card p-10 text-center">
                <div className="text-5xl mb-4">😴</div>
                <p className="font-serif text-xl text-[#9aa3b2]">The village sleeps…</p>
                <p className="text-[#5a6272] text-sm mt-2">Await the morning announcement.</p>
              </div>
            )}
          </div>
        )}

        {/* ======== DAY ======== */}
        {game.phase === 'day' && (
          <div className="space-y-5 animate-fade-in">
            <div className="text-center py-4">
              <p className="text-[#5a6272] text-xs uppercase tracking-widest mb-1">Round {game.round_number}</p>
              <h2 className="font-serif text-4xl text-[#c9a84c] mb-4">Morning Breaks</h2>
              <CountdownTimer targetDate={getNextDeadline('day')} label="Voting closes in" />
            </div>
            {announcements[0] && (
              <div className="council-card p-5 border-[#c9a84c]/30">
                <p className="text-xs uppercase tracking-widest text-[#c9a84c] mb-2">📜 Announcement</p>
                <p className="text-[#c8d0dc] leading-relaxed font-serif text-lg">{announcements[0].content}</p>
              </div>
            )}
            <div className="council-card p-5 text-center">
              <p className="text-[#c9a84c] font-serif text-lg">💬 Head to the group chat to discuss</p>
              <p className="text-[#5a6272] text-sm mt-1">Debate and strategise before voting closes.</p>
            </div>
          </div>
        )}

        {/* ======== VOTE ======== */}
        {game.phase === 'vote' && (
          <div className="space-y-5 animate-fade-in">
            <div className="text-center py-4">
              <p className="text-[#5a6272] text-xs uppercase tracking-widest mb-1">Round {game.round_number}</p>
              <h2 className="font-serif text-4xl text-[#c0392b] mb-4">Cast Your Verdict</h2>
              <CountdownTimer targetDate={getNextDeadline('vote')} label="Voting closes in" />
            </div>

            {game.skip_banishment ? (
              <div className="council-card p-8 text-center">
                <p className="font-serif text-xl text-[#9aa3b2]">The Council has decided no one will be banished this week.</p>
              </div>
            ) : \!isBanished && (
              hasVoted ? (
                <div className="council-card p-5 text-center">
                  <p className="text-[#c9a84c] font-serif text-xl mb-1">Your vote has been cast</p>
                  <p className="text-[#9aa3b2] text-sm">
                    You voted to banish: <strong className="text-white">{allPlayers.find(p => p.id === selectedTarget)?.name}</strong>
                  </p>
                </div>
              ) : (
                <div className="council-card p-5">
                  <h3 className="font-serif text-lg text-[#c8d0dc] mb-1">Who should the Council banish?</h3>
                  <p className="text-[#5a6272] text-sm mb-4">Your vote is public — all players will see your choice.</p>
                  <div className="space-y-2 mb-4">
                    {alivePlayers.filter(p => p.id \!== playerId).map(p => (
                      <button key={p.id} onClick={() => setSelectedTarget(p.id)}
                        className={`w-full text-left p-4 rounded-lg border transition-all font-medium ${selectedTarget === p.id ? 'border-[#c0392b] bg-[#3a1a1a]/40 text-[#f87171]' : 'border-[#2a2a3a] text-[#c8d0dc] hover:border-[#c0392b]/50'}`}>
                        {p.name}
                      </button>
                    ))}
                  </div>
                  {voteError && <p className="text-[#f87171] text-sm mb-3">{voteError}</p>}
                  <button onClick={submitBanishVote} disabled={\!selectedTarget || submittingVote} className="btn-primary w-full">
                    {submittingVote ? 'Casting vote…' : 'Cast Vote — this cannot be undone'}
                  </button>
                </div>
              )
            )}

            {/* Live public tally — visible to all */}
            <VoteTally
              votes={banishVoteDisplay}
              alivePlayers={alivePlayers.map(p => p.name)}
              showVoters={true}
              title="Live Banishment Vote"
            />
          </div>
        )}

        {/* ======== ENDED ======== */}
        {game.phase === 'ended' && (
          <div className="space-y-6 animate-fade-in text-center py-8">
            <h2 className={`font-serif text-6xl font-black ${game.winner === 'traitors' ? 'text-[#c0392b] animate-glow-pulse' : 'text-[#c9a84c] animate-gold-glow'}`}>
              {game.winner === 'traitors' ? 'The Traitors Win' : game.winner === 'faithfuls' ? 'The Faithfuls Win' : 'Game Over'}
            </h2>
            <div className="divider-gold" />
            <div className="council-card p-5 text-left">
              <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-4">Full Player Roster</p>
              <div className="space-y-3">
                {allPlayers.map(p => (
                  <div key={p.id} className="flex items-center justify-between">
                    <span className="text-[#c8d0dc]">{p.name}{p.id === playerId ? ' (you)' : ''}</span>
                    <div className="flex items-center gap-2">
                      <span className={p.role === 'traitor' ? 'role-badge-traitor' : 'role-badge-faithful'}>{p.role}</span>
                      {\!p.is_alive && <span className="text-[#5a6272] text-xs">Eliminated</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ======== ANNOUNCEMENTS HISTORY ======== */}
        {announcements.length > 0 && \!['lobby', 'ended'].includes(game.phase) && (
          <div className="pt-4">
            <div className="divider-gold" />
            <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-3">Past Announcements</p>
            <div className="space-y-3">
              {announcements.map((a, i) => (
                <div key={a.id} className={`council-card p-4 ${i === 0 ? 'border-[#c9a84c]/20' : ''}`}>
                  <p className="text-[#c8d0dc] text-sm leading-relaxed">{a.content}</p>
                  <p className="text-[#5a6272] text-xs mt-2">Round {a.round} · {new Date(a.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======== CONFESSIONAL ======== */}
        {\!['lobby', 'ended'].includes(game.phase) && \!isBanished && (
          <div className="pt-2">
            <button onClick={() => setShowConfessional(v => \!v)} className="btn-ghost w-full text-sm">
              {showConfessional ? '✕ Close Confessional' : '🕯️ Send a Confessional to the Moderator'}
            </button>
            {showConfessional && (
              <div className="council-card p-4 mt-3 animate-fade-in">
                <p className="text-xs text-[#5a6272] mb-3">Your message is private — only the Moderator will read it.</p>
                {confessionalSent ? (
                  <p className="text-[#c9a84c] text-sm text-center py-2">✓ Confessional delivered.</p>
                ) : (
                  <>
                    <textarea className="council-input mb-3 resize-none" rows={3} placeholder="Speak your truth…"
                      value={confessionalText} onChange={e => setConfessionalText(e.target.value)} />
                    <button onClick={submitConfessional} disabled={\!confessionalText.trim()} className="btn-ghost w-full text-sm">
                      Send Confessional
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  )
}
