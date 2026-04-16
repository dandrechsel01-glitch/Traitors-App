import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function GET(req: NextRequest, { params }: { params: { gameCode: string } }) {
  const { data, error } = await supabaseAdmin
    .from('games')
    .select('*')
    .eq('code', params.gameCode.toUpperCase())
    .maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (\!data) return NextResponse.json({ error: 'Game not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(req: NextRequest, { params }: { params: { gameCode: string } }) {
  try {
    const updates = await req.json()
    const { data, error } = await supabaseAdmin
      .from('games')
      .update(updates)
      .eq('code', params.gameCode.toUpperCase())
      .select()
      .single()
    if (error) throw error
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
