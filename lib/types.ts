export type Phase = 'lobby' | 'night' | 'day' | 'vote' | 'ended'
export type Role = 'faithful' | 'traitor'
export type SpecialRole = 'detective' | 'shield' | null

export interface Game {
  id: string
  code: string
  name: string
  phase: Phase
  round_number: number
  created_by: string
  moderator_password_hash: string
  special_roles_enabled: boolean
  skip_murder: boolean
  skip_banishment: boolean
  winner: string | null
  created_at: string
}

export interface Player {
  id: string
  game_id: string
  name: string
  role: Role
  special_role: SpecialRole
  is_alive: boolean
  role_assigned: boolean
  joined_at: string
}

export interface Vote {
  id: string
  game_id: string
  round: number
  voter_id: string
  target_id: string
  vote_type: 'murder' | 'banishment' | 'detective'
  is_public: boolean
  created_at: string
}

export interface Round {
  id: string
  game_id: string
  round_number: number
  murdered_player_id: string | null
  banished_player_id: string | null
  announcement: string | null
  vote_summary: string | null
  murder_skipped: boolean
  banishment_skipped: boolean
  revival_player_id: string | null
  revival_announcement: string | null
  created_at: string
}

export interface Announcement {
  id: string
  game_id: string
  round: number
  content: string
  created_at: string
}

export interface Confessional {
  id: string
  game_id: string
  player_id: string
  round: number
  content: string
  gm_response: string | null
  created_at: string
}
