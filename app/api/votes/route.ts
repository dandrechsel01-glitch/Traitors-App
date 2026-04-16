import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const gameId = searchParams.get('gameId')
  const round = searchParams.get('round')
  const voteType = searchParams.get('voteType')
  let query = supabaseAdmin.from('votes').select('*')
  if (gameId) query = query.eq('game_id', gameId)
  if (round) query = query.eq('round', parseInt(round))
  if (voteType) query = query.eq('vote_type', voteType)
  const { data, error } = await query.order('created_at')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  try {
    const { gameId, round, voterId, targetId, voteType, isPublic } = await req.json()
    if (\!gameId || \!voterId || \!targetId || \!voteType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    // Upsert: one vote per voter per round per type
    const { data, error } = await supabaseAdmin
      .from('votes')
      .upsert({
        game_id: gameId,
        round: round || 0,
        voter_id: voterId,
        target_id: targetId,
        vote_type: voteType,
        is_public: isPublic \!== false,
      }, { onConflict: 'game_id,round,voter_id,vote_type' })
      .select().single()
    if (error) throw error
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
