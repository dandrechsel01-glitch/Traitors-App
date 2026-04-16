interface VoteEntry {
  voterName: string
  targetName: string
}

interface VoteTallyProps {
  votes: VoteEntry[]
  alivePlayers: string[]
  showVoters?: boolean
  title?: string
}

export default function VoteTally({ votes, alivePlayers, showVoters = true, title = 'Vote Tally' }: VoteTallyProps) {
  // Build tally
  const tally: Record<string, { count: number; voters: string[] }> = {}
  votes.forEach(v => {
    if (\!tally[v.targetName]) tally[v.targetName] = { count: 0, voters: [] }
    tally[v.targetName].count++
    tally[v.targetName].voters.push(v.voterName)
  })

  const sorted = Object.entries(tally).sort((a, b) => b[1].count - a[1].count)
  const maxVotes = sorted[0]?.[1].count || 1
  const hasVoted = new Set(votes.map(v => v.voterName))
  const notVoted = alivePlayers.filter(p => \!hasVoted.has(p))

  return (
    <div className="council-card p-5">
      <h3 className="font-serif text-lg text-[#c9a84c] mb-4">{title}</h3>
      <p className="text-xs text-[#5a6272] uppercase tracking-widest mb-4">{votes.length} vote{votes.length \!== 1 ? 's' : ''} cast</p>

      {sorted.length === 0 && (
        <p className="text-[#5a6272] text-sm italic text-center py-4">No votes yet</p>
      )}

      <div className="space-y-4">
        {sorted.map(([name, data]) => (
          <div key={name}>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[#c8d0dc] font-medium">{name}</span>
              <span className="text-[#c9a84c] font-bold text-lg">{data.count}</span>
            </div>
            <div className="h-2 bg-[#13131a] rounded-full overflow-hidden mb-1">
              <div
                className="h-full bg-gradient-to-r from-[#8b1a1a] to-[#c0392b] rounded-full transition-all duration-500"
                style={{ width: `${(data.count / maxVotes) * 100}%` }}
              />
            </div>
            {showVoters && data.voters.length > 0 && (
              <p className="text-xs text-[#5a6272] mt-1">
                Voted by: {data.voters.join(', ')}
              </p>
            )}
          </div>
        ))}
      </div>

      {notVoted.length > 0 && (
        <div className="mt-4 pt-4 border-t border-[#2a2a3a]">
          <p className="text-xs uppercase tracking-widest text-[#5a6272] mb-2">Awaiting votes</p>
          <div className="flex flex-wrap gap-2">
            {notVoted.map(name => (
              <span key={name} className="text-xs bg-[#13131a] text-[#5a6272] px-2 py-1 rounded border border-[#2a2a3a]">
                {name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
