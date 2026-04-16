'use client'
import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import VoteTally from '@/components/VoteTally'
import CountdownTimer from '@/components/CountdownTimer'
import { getWeeklySchedule, getNextDeadline, formatCSTDate } from '@/lib/schedule'
import type { Game, Player, Vote, Round, Announcement, Confessional } from '@/lib/types'

// ─── Password Gate ───────────────────────────────────────────────────────────
function PasswordGate({ gameCode, onAuth }: { gameCode: string; onAuth: () => void }) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(`gm_password_${gameCode}`)
    if (saved) onAuth()
  }, [gameCode, onAuth])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await fetch(`/api/games/${gameCode}`)
      const game = await res.json()
      if (game.moderator_password_hash === pw) {
        localStorage.setItem(`gm_password_${gameCode}`, pw)
        onAuth()
      } else {
        setError('Incorrect password.')
      }
    } catch { setError('Could not verify. Try again.') }
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm animate-fade-in">
        <p className="text-[#5a6272] text-xs uppercase tracking-widest mb-2 text-center">GM Access</p>
        <h1 className="font-serif text-4xl text-[#c9a84c] text-center mb-8">The Council</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="password" className="council-input" placeholder="Moderator password"
            value={pw} onChange={e => setPw(e.target.value)} autoFocus />
          {error && <p className="text-[#f87171] text-sm">{error}</p>}
          <button type="submit" className="btn-gold w-full" disabled={loading || \!pw}>
            {loading ? 'Checking…' : 'Enter Dashboard'}
          </button>
        </form>
      </div>
    </div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function GMDashboard() {
  const params = useParams()
  const gameCode = (params.gameCode as string).toUpperCase()
  const router = useRouter()

  const [authed, setAuthed] = useState(false)
  const [game, setGame] = useState<Game | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [votes, setVotes] = useState<Vote[]>([])
  const [murderVotes, setMurderVotes] = useState<Vote[]>([])
  const [rounds, setRounds] = useState<Round[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [confessionals, setConfessionals] = useState<Confessional[]>([])
  const [loading, setLoading] = useState(true)

  // Phase advance state
  const [advancing, setAdvancing] = useState(false)
  const [murderAnnouncement, setMurderAnnouncement] = useState('')
  const [selectedMurderedId, setSelectedMurderedId] = useState('')
  const [skipMurder, setSkipMurder] = useState(false)
  const [skipBanishment, setSkipBanishment] = useState(false)
  const [selectedBanishedId, setSelectedBanishedId] = useState('')
  const [forceEnd, setForceEnd] = useState(false)
  const [winner, setWinner] = useState<'traitors' | 'faithfuls'>('faithfuls')
  const [showEndForm, setShowEndForm] = useState(false)

  // Announcement composer
  const [annText, setAnnText] = useState('')
  const [postingAnn, setPostingAnn] = useState(false)

  // Revive
  const [revivePlayerId, setRevivePlayerId] = useState('')
  const [reviveRole, setReviveRole] = useState<'faithful' | 'traitor'>('faithful')
  const [reviveAnnouncement, setReviveAnnouncement] = useState('')
  const [showReviveForm, setShowReviveForm] = useState<string | null>(null)

  // Confessional response
  const [confResponses, setConfResponses] = useState<Record<string, string>>({})

  // Traitor count for randomise
  const [traitorCount, setTraitorCount] = useState(2)

  // Detective investigation response
  const [detectiveResponses, setDetectiveResponses] = useState<Record<string, string>>({})
  const [detectiveVotes, setDetectiveVotes] = useState<Vote[]>([])

  const loadData = useCallback(async () => {
    try {
      const gameRes = await fetch(`/api/games/${gameCode}`)
      if (\!gameRes.ok) return
      const gameData: Game = await gameRes.json()
      setGame(gameData)
      setSkipMurder(gameData.skip_murder)
      setSkipBanishment(gameData.skip_banishment)

      const [playersRes, annRes, confRes] = await Promise.all([
        fetch(`/api/games/${gameCode}/players`),
        fetch(`/api/announcements?gameId=${gameData.id}`),
        fetch(`/api/confessionals?gameId=${gameData.id}`),
      ])
      const playersData: Player[] = await playersRes.json()
      setPlayers(playersData)
      setAnnouncements(await annRes.json())
      setConfessionals(await confRes.json())

      // Votes
      const [bvRes, mvRes, dvRes] = await Promise.all([
        fetch(`/api/votes?gameId=${gameData.id}&round=${gameData.round_number}&voteType=banishment`),
        fetch(`/api/votes?gameId=${gameData.id}&round=${gameData.round_number}&voteType=murder`),
        fetch(`/api/votes?gameId=${gameData.id}&round=${gameData.round_number}&voteType=detective`),
      ])
      setVotes(await bvRes.json())
      setMurderVotes(await mvRes.json())
      setDetectiveVotes(await dvRes.json())

      // Rounds history
      const { data: roundsData } = await supabase
        .from('rounds').select('*').eq('game_id', gameData.id).order('round_number')
      setRounds(roundsData ?? [])

      setLoading(false)
    } catch (err) { setLoading(false) }
  }, [gameCode])

  useEffect(() => { if (authed) loadData() }, [authed, loadData])

  // Realtime
  useEffect(() => {
    if (\!game?.id || \!authed) return
    const channel = supabase
      .channel(`gm_${game.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'games', filter: `id=eq.${game.id}` },
        p => { setGame(p.new as Game) })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `game_id=eq.${game.id}` },
        () => loadData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `game_id=eq.${game.id}` },
        () => loadData())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'announcements', filter: `game_id=eq.${game.id}` },
        p => setAnnouncements(prev => [p.new as Announcement, ...prev]))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'confessionals', filter: `game_id=eq.${game.id}` },
        () => loadData())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [game?.id, authed, loadData])

  // ─── Actions ───────────────────────────────────────────────────────────────

  const changeRole = async (playerId: string, newRole: 'faithful' | 'traitor') => {
    await fetch(`/api/players/${playerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole, role_assigned: true }),
    })
    await loadData()
  }

  const banishPlayer = async (playerId: string) => {
    await fetch(`/api/players/${playerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_alive: false, role: 'banished' }),
    })
    await loadData()
  }

  const revivePlayer = async (playerId: string) => {
    await fetch(`/api/players/${playerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_alive: true, role: reviveRole, role_assigned: true }),
    })
    if (reviveAnnouncement.trim()) {
      await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: game\!.id, round: game\!.round_number, content: reviveAnnouncement }),
      })
    }
    setShowReviveForm(null); setReviveAnnouncement('')
    await loadData()
  }

  const setSpecialRole = async (playerId: string, role: string | null) => {
    await fetch(`/api/players/${playerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ special_role: role }),
    })
    await loadData()
  }

  const randomiseTraitors = async () => {
    if (\!game) return
    const alive = players.filter(p => p.is_alive)
    const shuffled = [...alive].sort(() => Math.random() - 0.5)
    const traitors = shuffled.slice(0, traitorCount).map(p => p.id)
    await Promise.all(players.map(p =>
      fetch(`/api/players/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: traitors.includes(p.id) ? 'traitor' : 'faithful', role_assigned: true }),
      })
    ))
    await loadData()
  }

  const assignAllRoles = async () => {
    await Promise.all(players.map(p =>
      fetch(`/api/players/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role_assigned: true }),
      })
    ))
    await loadData()
  }

  const advancePhase = async () => {
    if (\!game) return
    setAdvancing(true)
    try {
      const body: any = {
        skipMurder,
        skipBanishment,
        murderedPlayerId: selectedMurderedId || null,
        banishedPlayerId: selectedBanishedId || null,
        murderAnnouncement: murderAnnouncement || null,
      }
      if (forceEnd) {
        body.forceEnd = true
        // Update winner
        await fetch(`/api/games/${gameCode}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ winner }),
        })
      }
      const res = await fetch(`/api/games/${gameCode}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const updated = await res.json()
      setGame(updated)
      setSelectedMurderedId(''); setSelectedBanishedId(''); setMurderAnnouncement(''); setForceEnd(false)
      await loadData()
    } catch {}
    setAdvancing(false)
  }

  const updateSkips = async (sm: boolean, sb: boolean) => {
    setSkipMurder(sm); setSkipBanishment(sb)
    await fetch(`/api/games/${gameCode}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ skip_murder: sm, skip_banishment: sb }),
    })
  }

  const postAnnouncement = async () => {
    if (\!annText.trim() || \!game) return
    setPostingAnn(true)
    await fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: game.id, round: game.round_number, content: annText }),
    })
    setAnnText(''); setPostingAnn(false)
    await loadData()
  }

  const respondToConfessional = async (id: string, response: string) => {
    await fetch('/api/confessionals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, gmResponse: response }),
    })
    await loadData()
  }

  const endGame = async () => {
    await fetch(`/api/games/${gameCode}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phase: 'ended', winner }),
    })
    await loadData()
  }

  // ─── Guard ─────────────────────────────────────────────────────────────────
  if (\!authed) return <PasswordGate gameCode={gameCode} onAuth={() => setAuthed(true)} />
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="font-serif text-2xl text-[#c9a84c] animate-gold-glow">Loading dashboard…</p>
    </div>
  )
  if (\!game) return (
    <div className="min-h-screen flex items-center justify-center text-center">
      <p className="text-[#f87171] font-serif text-2xl">Game not found.</p>
    </div>
  )

  // ─── Computed ──────────────────────────────────────────────────────────────
  const alivePlayers = players.filter(p => p.is_alive)
  const deadPlayers = players.filter(p => \!p.is_alive)
  const traitorPlayers = players.filter(p => p.role === 'traitor')
  const schedule = getWeeklySchedule()

  const banishVoteDisplay = votes.map(v => ({
    voterName: players.find(p => p.id === v.voter_id)?.name ?? '?',
    targetName: players.find(p => p.id === v.target_id)?.name ?? '?',
  }))
  const murderVoteDisplay = murderVotes.map(v => ({
    voterName: players.find(p => p.id === v.voter_id)?.name ?? '?',
    targetName: players.find(p => p.id === v.target_id)?.name ?? '?',
  }))

  // Tally banishment votes
  const banishTally: Record<string, number> = {}
  votes.forEach(v => {
    const name = players.find(p => p.id === v.target_id)?.name ?? v.target_id
    banishTally[name] = (banishTally[name] ?? 0) + 1
  })
  const topBanished = Object.entries(banishTally).sort((a, b) => b[1] - a[1])[0]

  const phaseBadge: Record<string, string> = {
    lobby: 'phase-lobby', night: 'phase-night', day: 'phase-day', vote: 'phase-vote', ended: 'phase-ended',
  }

  const nextPhaseLabel: Record<string, string> = {
    lobby: 'Begin Night Phase (Round 1)',
    night: 'Advance to Day Phase',
    day: 'Open Banishment Voting',
    vote: 'Advance to Next Round',
    ended: '—',
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-[#2a2a3a] sticky top-0 z-30 bg-[#0d0d0f]/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-serif text-xl text-[#c9a84c]">{game.name}</h1>
            <p className="text-xs text-[#5a6272]">GM Dashboard · Code: <span className="font-mono text-[#c9a84c]">{game.code}</span></p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-[#5a6272]">Round {game.round_number}</span>
            <span className={`phase-badge ${phaseBadge[game.phase] ?? 'phase-lobby'}`}>{game.phase}</span>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">

        {/* ── JOIN LINK ── */}
        <div className="council-card p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-1">Player Join Link</p>
            <p className="font-mono text-[#c9a84c] text-lg">{typeof window \!== 'undefined' ? `${window.location.origin}/join/${game.code}` : `/join/${game.code}`}</p>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(`${window.location.origin}/join/${game.code}`)}
            className="btn-ghost text-sm px-4 py-2"
          >Copy Link</button>
        </div>

        {/* ── WEEKLY SCHEDULE ── */}
        <section>
          <h2 className="font-serif text-xl text-[#c9a84c] mb-4">Weekly Schedule</h2>
          <div className="council-card divide-y divide-[#2a2a3a]">
            {schedule.map((item, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-[#c8d0dc] text-sm">{item.label}</p>
                  <p className="text-[#5a6272] text-xs mt-0.5">{formatCSTDate(item.deadline)}</p>
                </div>
                <span className={`text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full ${
                  item.status === 'active' ? 'bg-green-900/30 text-green-400 border border-green-500/30' :
                  item.status === 'closed' ? 'bg-[#1a1a24] text-[#5a6272] border border-[#2a2a3a]' :
                  'bg-[#1a1a24] text-[#c9a84c] border border-[#c9a84c]/20'
                }`}>
                  {item.status === 'active' ? '● Active' : item.status === 'closed' ? 'Closed' : 'Upcoming'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* ── GAME CONTROLS ── */}
          <section className="space-y-4">
            <h2 className="font-serif text-xl text-[#c9a84c]">Game Controls</h2>
            <div className="council-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[#9aa3b2] text-sm">Current Phase</span>
                <span className={`phase-badge ${phaseBadge[game.phase] ?? 'phase-lobby'}`}>{game.phase}</span>
              </div>

              {/* Skip toggles */}
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 accent-[#c9a84c]" checked={skipMurder}
                    onChange={e => updateSkips(e.target.checked, skipBanishment)} />
                  <span className="text-sm text-[#c8d0dc]">Skip murder this round</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 accent-[#c9a84c]" checked={skipBanishment}
                    onChange={e => updateSkips(skipMurder, e.target.checked)} />
                  <span className="text-sm text-[#c8d0dc]">Skip banishment vote this round</span>
                </label>
              </div>

              {/* Night → Day: murder announcement */}
              {game.phase === 'night' && \!skipMurder && (
                <div className="space-y-3 pt-2 border-t border-[#2a2a3a]">
                  <p className="text-xs uppercase tracking-widest text-[#5a6272]">Murder Details (for Day announcement)</p>
                  <select className="council-input" value={selectedMurderedId} onChange={e => setSelectedMurderedId(e.target.value)}>
                    <option value="">— Select murdered player (optional) —</option>
                    {alivePlayers.filter(p => p.role \!== 'traitor').map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <textarea className="council-input resize-none" rows={3}
                    placeholder="Write the morning announcement (what happened at the castle last night…)"
                    value={murderAnnouncement} onChange={e => setMurderAnnouncement(e.target.value)} />
                </div>
              )}

              {/* Vote → Night: confirm banishment */}
              {game.phase === 'vote' && \!skipBanishment && (
                <div className="space-y-3 pt-2 border-t border-[#2a2a3a]">
                  <p className="text-xs uppercase tracking-widest text-[#5a6272]">Confirm Banishment</p>
                  {topBanished && (
                    <p className="text-[#c9a84c] text-sm">Top vote: <strong>{topBanished[0]}</strong> ({topBanished[1]} votes)</p>
                  )}
                  <select className="council-input" value={selectedBanishedId} onChange={e => setSelectedBanishedId(e.target.value)}>
                    <option value="">— Confirm who is banished —</option>
                    {alivePlayers.map(p => (
                      <option key={p.id} value={p.id}>{p.name}{p.id && votes.find(v => v.target_id === p.id) ? ` (${banishTally[p.name] ?? 0} votes)` : ''}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* End game */}
              <div className="pt-2 border-t border-[#2a2a3a]">
                {showEndForm ? (
                  <div className="space-y-3">
                    <p className="text-xs uppercase tracking-widest text-[#5a6272]">Declare Winner</p>
                    <select className="council-input" value={winner} onChange={e => setWinner(e.target.value as any)}>
                      <option value="faithfuls">Faithfuls Win</option>
                      <option value="traitors">Traitors Win</option>
                    </select>
                    <div className="flex gap-2">
                      <button onClick={endGame} className="btn-primary flex-1 text-sm py-2">End Game</button>
                      <button onClick={() => setShowEndForm(false)} className="btn-ghost flex-1 text-sm py-2">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setShowEndForm(true)} className="btn-ghost w-full text-sm text-[#f87171] border-[#8b1a1a]/50">
                    End Game Early
                  </button>
                )}
              </div>

              {/* Advance phase */}
              {game.phase \!== 'ended' && (
                <button onClick={advancePhase} disabled={advancing}
                  className="btn-gold w-full py-3 text-base">
                  {advancing ? 'Advancing…' : nextPhaseLabel[game.phase]}
                </button>
              )}
            </div>
          </section>

          {/* ── VOTE TALLIES ── */}
          <section className="space-y-4">
            <h2 className="font-serif text-xl text-[#c9a84c]">Vote Tallies</h2>
            <VoteTally
              votes={banishVoteDisplay}
              alivePlayers={alivePlayers.map(p => p.name)}
              showVoters={true}
              title="Banishment Votes (Public)"
            />
            <VoteTally
              votes={murderVoteDisplay}
              alivePlayers={traitorPlayers.map(p => p.name)}
              showVoters={true}
              title="Murder Votes (Private — GM Only)"
            />
          </section>
        </div>

        {/* ── PLAYER ROSTER ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl text-[#c9a84c]">Player Roster</h2>
            {game.phase === 'lobby' && (
              <div className="flex items-center gap-2">
                <select className="council-input py-1 px-2 text-sm w-20"
                  value={traitorCount} onChange={e => setTraitorCount(parseInt(e.target.value))}>
                  {[1,2,3,4].map(n => <option key={n} value={n}>{n} Traitor{n>1?'s':''}</option>)}
                </select>
                <button onClick={randomiseTraitors} className="btn-ghost text-sm px-3 py-2">Randomise</button>
                <button onClick={assignAllRoles} className="btn-gold text-sm px-3 py-2">Reveal Roles</button>
              </div>
            )}
          </div>

          <div className="council-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2a2a3a]">
                  {['Player', 'Role', 'Status', 'Banish Vote', 'Murder Vote', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs uppercase tracking-widest text-[#5a6272]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2a2a3a]">
                {players.map(p => {
                  const myBanishVote = votes.find(v => v.voter_id === p.id)
                  const myMurderVote = murderVotes.find(v => v.voter_id === p.id)
                  const banishTarget = myBanishVote ? players.find(pl => pl.id === myBanishVote.target_id)?.name : null
                  const murdTarget = myMurderVote ? players.find(pl => pl.id === myMurderVote.target_id)?.name : null

                  return (
                    <tr key={p.id} className={`hover:bg-[#1a1a24]/50 transition-colors ${\!p.is_alive ? 'opacity-60' : ''}`}>
                      <td className="px-4 py-3">
                        <span className="text-[#c8d0dc] font-medium">{p.name}</span>
                        {p.special_role && (
                          <span className="ml-2 text-xs text-purple-400">{p.special_role === 'detective' ? '🔍' : '🛡️'}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {game.phase === 'lobby' ? (
                          <select
                            className="text-xs bg-[#13131a] border border-[#2a2a3a] rounded px-2 py-1 text-[#c8d0dc]"
                            value={p.role}
                            onChange={e => changeRole(p.id, e.target.value as 'faithful' | 'traitor')}
                          >
                            <option value="faithful">Faithful</option>
                            <option value="traitor">Traitor</option>
                          </select>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className={p.role === 'traitor' ? 'role-badge-traitor' : p.is_alive ? 'role-badge-faithful' : 'role-badge-banished'}>
                              {p.role}
                            </span>
                            {/* Mid-game role change */}
                            <select
                              className="text-xs bg-[#13131a] border border-[#2a2a3a] rounded px-1 py-0.5 text-[#5a6272] ml-1"
                              value={p.role === 'banished' ? 'faithful' : p.role}
                              onChange={e => changeRole(p.id, e.target.value as 'faithful' | 'traitor')}
                            >
                              <option value="faithful">→ Faithful</option>
                              <option value="traitor">→ Traitor</option>
                            </select>
                          </div>
                        )}
                        {/* Special role (if game has special roles) */}
                        {game.special_roles_enabled && p.role \!== 'traitor' && (
                          <select
                            className="text-xs bg-[#13131a] border border-[#2a2a3a] rounded px-1 py-0.5 text-[#5a6272] mt-1 block"
                            value={p.special_role ?? ''}
                            onChange={e => setSpecialRole(p.id, e.target.value || null)}
                          >
                            <option value="">No special role</option>
                            <option value="detective">🔍 Detective</option>
                            <option value="shield">🛡️ Shield</option>
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold ${p.is_alive ? 'text-green-400' : 'text-[#5a6272]'}`}>
                          {p.is_alive ? '● Alive' : '✕ Eliminated'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#9aa3b2] text-xs">
                        {banishTarget ? <span className="text-[#f87171]">→ {banishTarget}</span> : <span className="text-[#5a6272]">—</span>}
                      </td>
                      <td className="px-4 py-3 text-[#9aa3b2] text-xs">
                        {p.role === 'traitor'
                          ? murdTarget ? <span className="text-[#c0392b]">→ {murdTarget}</span> : <span className="text-[#5a6272]">Not voted</span>
                          : <span className="text-[#5a6272]">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {p.is_alive ? (
                            <button onClick={() => banishPlayer(p.id)}
                              className="text-xs px-2 py-1 rounded border border-[#8b1a1a]/50 text-[#f87171] hover:bg-[#3a1a1a]/40 transition-colors">
                              Banish
                            </button>
                          ) : (
                            showReviveForm === p.id ? (
                              <div className="flex flex-col gap-1 min-w-[200px]">
                                <select className="text-xs bg-[#13131a] border border-[#2a2a3a] rounded px-2 py-1 text-[#c8d0dc]"
                                  value={reviveRole} onChange={e => setReviveRole(e.target.value as any)}>
                                  <option value="faithful">Revive as Faithful</option>
                                  <option value="traitor">Revive as Traitor</option>
                                </select>
                                <input className="council-input text-xs py-1" placeholder="Optional revival announcement"
                                  value={reviveAnnouncement} onChange={e => setReviveAnnouncement(e.target.value)} />
                                <div className="flex gap-1">
                                  <button onClick={() => revivePlayer(p.id)}
                                    className="text-xs px-2 py-1 rounded border border-green-500/50 text-green-400 hover:bg-green-900/20 transition-colors flex-1">
                                    Revive
                                  </button>
                                  <button onClick={() => setShowReviveForm(null)}
                                    className="text-xs px-2 py-1 rounded border border-[#2a2a3a] text-[#5a6272] hover:bg-[#1a1a24] transition-colors">
                                    
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button onClick={() => { setShowReviveForm(p.id); setReviveRole('faithful') }}
                                className="text-xs px-2 py-1 rounded border border-green-500/30 text-green-400 hover:bg-green-900/20 transition-colors">
                                Revive
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* ── ANNOUNCEMENT COMPOSER ── */}
          <section>
            <h2 className="font-serif text-xl text-[#c9a84c] mb-4">Post Announcement</h2>
            <div className="council-card p-5 space-y-3">
              <textarea className="council-input resize-none" rows={4}
                placeholder="Write an announcement for all players…"
                value={annText} onChange={e => setAnnText(e.target.value)} />
              <button onClick={postAnnouncement} disabled={\!annText.trim() || postingAnn} className="btn-primary w-full">
                {postingAnn ? 'Posting…' : 'Post to All Players'}
              </button>
            </div>
            {announcements.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="text-xs uppercase tracking-widest text-[#5a6272]">Recent Announcements</p>
                {announcements.slice(0, 5).map(a => (
                  <div key={a.id} className="council-card p-3">
                    <p className="text-[#c8d0dc] text-sm">{a.content}</p>
                    <p className="text-[#5a6272] text-xs mt-1">Round {a.round} · {new Date(a.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ── CONFESSIONALS ── */}
          <section>
            <h2 className="font-serif text-xl text-[#c9a84c] mb-4">
              Confessionals {confessionals.filter(c => \!c.gm_response).length > 0 && (
                <span className="ml-2 text-sm bg-[#8b1a1a] text-white px-2 py-0.5 rounded-full">
                  {confessionals.filter(c => \!c.gm_response).length} new
                </span>
              )}
            </h2>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {confessionals.length === 0 && (
                <p className="text-[#5a6272] text-sm italic">No confessionals yet.</p>
              )}
              {confessionals.map(c => {
                const player = players.find(p => p.id === c.player_id)
                return (
                  <div key={c.id} className="council-card p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[#c9a84c] text-sm font-medium">{player?.name ?? 'Unknown'}</span>
                      <span className="text-[#5a6272] text-xs">Round {c.round}</span>
                    </div>
                    <p className="text-[#c8d0dc] text-sm mb-3">{c.content}</p>
                    {c.gm_response ? (
                      <div className="bg-[#13131a] rounded p-2">
                        <p className="text-xs text-[#5a6272] mb-1">Your response:</p>
                        <p className="text-[#9aa3b2] text-sm">{c.gm_response}</p>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input className="council-input text-sm py-2 flex-1"
                          placeholder="Reply privately…"
                          value={confResponses[c.id] ?? ''}
                          onChange={e => setConfResponses(r => ({ ...r, [c.id]: e.target.value }))} />
                        <button
                          onClick={() => { if (confResponses[c.id]) respondToConfessional(c.id, confResponses[c.id]) }}
                          className="btn-ghost text-sm px-3 py-2">Send</button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        {/* ── DETECTIVE INVESTIGATIONS ── */}
        {game.special_roles_enabled && detectiveVotes.length > 0 && (
          <section>
            <h2 className="font-serif text-xl text-[#c9a84c] mb-4">Detective Investigations</h2>
            <div className="space-y-3">
              {detectiveVotes.map(dv => {
                const detective = players.find(p => p.id === dv.voter_id)
                const suspect = players.find(p => p.id === dv.target_id)
                return (
                  <div key={dv.id} className="council-card p-4 flex items-center gap-4">
                    <div className="flex-1">
                      <p className="text-sm text-[#c8d0dc]">
                        <span className="text-purple-400">Detective {detective?.name}</span> is investigating{' '}
                        <span className="font-bold">{suspect?.name}</span>
                      </p>
                      <p className="text-xs text-[#5a6272] mt-0.5">
                        True role: <span className={suspect?.role === 'traitor' ? 'text-[#f87171]' : 'text-[#60a5fa]'}>
                          {suspect?.role?.toUpperCase()}
                        </span>
                      </p>
                    </div>
                    <div className="flex gap-2 text-sm">
                      <span className="text-[#5a6272] text-xs">GM Response:</span>
                      <span className={`font-bold ${suspect?.role === 'traitor' ? 'text-[#f87171]' : 'text-[#60a5fa]'}`}>
                        {suspect?.role?.toUpperCase() ?? '?'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* ── ROUND HISTORY ── */}
        {rounds.length > 0 && (
          <section>
            <h2 className="font-serif text-xl text-[#c9a84c] mb-4">Round History</h2>
            <div className="space-y-3">
              {[...rounds].reverse().map(r => {
                const murdered = r.murdered_player_id ? players.find(p => p.id === r.murdered_player_id) : null
                const banished = r.banished_player_id ? players.find(p => p.id === r.banished_player_id) : null
                return (
                  <details key={r.id} className="council-card">
                    <summary className="px-5 py-3 cursor-pointer flex items-center justify-between hover:bg-[#1a1a24]/50 rounded-lg">
                      <span className="font-serif text-[#c9a84c]">Round {r.round_number}</span>
                      <span className="text-[#5a6272] text-xs">{new Date(r.created_at).toLocaleDateString()}</span>
                    </summary>
                    <div className="px-5 pb-4 pt-2 space-y-2 text-sm border-t border-[#2a2a3a]">
                      <p className="text-[#9aa3b2]">
                        <span className="text-[#5a6272]">Murdered:</span>{' '}
                        {r.murder_skipped ? 'Skipped' : murdered ? murdered.name : 'None'}
                      </p>
                      <p className="text-[#9aa3b2]">
                        <span className="text-[#5a6272]">Banished:</span>{' '}
                        {r.banishment_skipped ? 'Skipped' : banished ? banished.name : 'None confirmed'}
                      </p>
                      {r.announcement && (
                        <p className="text-[#c8d0dc] italic border-l-2 border-[#c9a84c]/30 pl-3">{r.announcement}</p>
                      )}
                    </div>
                  </details>
                )
              })}
            </div>
          </section>
        )}

      </div>
    </div>
  )
}
