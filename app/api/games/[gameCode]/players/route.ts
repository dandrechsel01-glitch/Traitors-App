import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(req: NextRequest, { params }: { params: { gameCode: string } }) {
  const { data: game } = await supabaseAdmin
    .from('games').select('id').eq('code', params.gameCode.toUpperCase()).maybeSingle()
  if (\!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })
  const { data, error } = await supabaseAdmin
    .from('players').select('*').eq('game_id', game.id).order('joined_at')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest, { params }: { params: { gameCode: string } }) {
  try {
    const { name } = await req.json()
    if (\!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 })
    const { data: game } = await supabaseAdmin
      .from('games').select('id').eq('code', params.gameCode.toUpperCase()).maybeSingle()
    if (\!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })
    const { data, error } = await supabaseAdmin
      .from('players')
      .insert({ game_id: game.id, name: name.trim(), role: 'faithful', is_alive: true, role_assigned: false })
      .select().single()
    if (error) throw error
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
