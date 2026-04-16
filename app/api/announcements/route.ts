import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const gameId = searchParams.get('gameId')
  if (\!gameId) return NextResponse.json({ error: 'gameId required' }, { status: 400 })
  const { data, error } = await supabaseAdmin
    .from('announcements').select('*').eq('game_id', gameId).order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  try {
    const { gameId, round, content } = await req.json()
    if (\!gameId || \!content) return NextResponse.json({ error: 'gameId and content required' }, { status: 400 })
    const { data, error } = await supabaseAdmin
      .from('announcements')
      .insert({ game_id: gameId, round: round || 0, content })
      .select().single()
    if (error) throw error
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
