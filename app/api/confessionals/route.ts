import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const gameId = searchParams.get('gameId')
  if (\!gameId) return NextResponse.json({ error: 'gameId required' }, { status: 400 })
  const { data, error } = await supabaseAdmin
    .from('confessionals').select('*').eq('game_id', gameId).order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  try {
    const { gameId, playerId, round, content } = await req.json()
    if (\!gameId || \!playerId || \!content) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }
    const { data, error } = await supabaseAdmin
      .from('confessionals')
      .insert({ game_id: gameId, player_id: playerId, round: round || 0, content })
      .select().single()
    if (error) throw error
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, gmResponse } = await req.json()
    const { data, error } = await supabaseAdmin
      .from('confessionals')
      .update({ gm_response: gmResponse })
      .eq('id', id)
      .select().single()
    if (error) throw error
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
