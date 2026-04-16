import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { generateUniqueCode } from '@/lib/gameCode'

export async function POST(req: NextRequest) {
  try {
    const { name, createdBy, password, specialRolesEnabled } = await req.json()
    if (\!name || \!createdBy || \!password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const code = await generateUniqueCode(supabaseAdmin)
    const { data, error } = await supabaseAdmin
      .from('games')
      .insert({
        code,
        name,
        created_by: createdBy,
        moderator_password_hash: password,
        phase: 'lobby',
        round_number: 0,
        special_roles_enabled: specialRolesEnabled || false,
      })
      .select()
      .single()
    if (error) throw error
    return NextResponse.json({ code, gameId: data.id })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
