import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'

export async function POST(req: NextRequest, { params }: { params: { gameCode: string } }) {
  try {
    const body = await req.json()
    const { murderedPlayerId, banishedPlayerId, murderAnnouncement, skipMurder, skipBanishment, revivalPlayerId, revivalAnnouncement, forceEnd } = body

    // Get game
    const { data: game, error: gameError } = await supabaseAdmin
      .from('games').select('*').eq('code', params.gameCode.toUpperCase()).maybeSingle()
    if (gameError || \!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })

    const phaseOrder = ['lobby', 'night', 'day', 'vote']
    const currentIdx = phaseOrder.indexOf(game.phase)
    let nextPhase = game.phase
    let newRound = game.round_number

    if (forceEnd) {
      nextPhase = 'ended'
    } else if (game.phase === 'lobby') {
      nextPhase = 'night'
      newRound = 1
    } else if (game.phase === 'night') {
      nextPhase = 'day'
      // Mark murdered player as dead
      if (murderedPlayerId && \!skipMurder) {
        await supabaseAdmin.from('players').update({ is_alive: false }).eq('id', murderedPlayerId)
      }
      // Create round record
      await supabaseAdmin.from('rounds').upsert({
        game_id: game.id,
        round_number: game.round_number,
        murdered_player_id: skipMurder ? null : murderedPlayerId || null,
        announcement: murderAnnouncement || null,
        murder_skipped: skipMurder || false,
        banishment_skipped: skipBanishment || false,
        revival_player_id: revivalPlayerId || null,
        revival_announcement: revivalAnnouncement || null,
      }, { onConflict: 'game_id,round_number' })
    } else if (game.phase === 'day') {
      nextPhase = 'vote'
    } else if (game.phase === 'vote') {
      // Record banishment
      if (banishedPlayerId && \!skipBanishment) {
        await supabaseAdmin.from('players').update({ is_alive: false, role: 'banished' }).eq('id', banishedPlayerId)
      }
      await supabaseAdmin.from('rounds').update({
        banished_player_id: skipBanishment ? null : banishedPlayerId || null,
        banishment_skipped: skipBanishment || false,
      }).eq('game_id', game.id).eq('round_number', game.round_number)
      nextPhase = 'night'
      newRound = game.round_number + 1
    }

    // Handle revival
    if (revivalPlayerId) {
      await supabaseAdmin.from('players').update({ is_alive: true }).eq('id', revivalPlayerId)
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('games')
      .update({ phase: nextPhase, round_number: newRound })
      .eq('id', game.id)
      .select().single()

    if (updateError) throw updateError
    return NextResponse.json(updated)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
