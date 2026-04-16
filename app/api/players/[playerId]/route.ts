import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(req: NextRequest, { params }: { params: { playerId: string } }) {
  const { data, error } = await supabaseAdmin
    .from('players').select('*').eq('id', params.playerId).maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (\!data) return NextResponse.json({ error: 'Player not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest, { params }: { params: { playerId: string } }) {
  try {
    const updates = await req.json()
    const { data, error } = await supabaseAdmin
      .from('players').update(updates).eq('id', params.playerId).select().single()
    if (error) throw error
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
