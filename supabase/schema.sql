-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Games table
create table if not exists games (
  id uuid primary key default uuid_generate_v4(),
  code text unique not null,
  name text not null,
  phase text not null default 'lobby',
  round_number integer default 0,
  created_by text not null,
  moderator_password_hash text not null,
  special_roles_enabled boolean default false,
  skip_murder boolean default false,
  skip_banishment boolean default false,
  winner text default null,
  created_at timestamptz default now()
);

-- Players table
create table if not exists players (
  id uuid primary key default uuid_generate_v4(),
  game_id uuid references games(id) on delete cascade,
  name text not null,
  role text not null default 'faithful',
  special_role text default null,
  is_alive boolean default true,
  role_assigned boolean default false,
  joined_at timestamptz default now()
);

-- Votes table
create table if not exists votes (
  id uuid primary key default uuid_generate_v4(),
  game_id uuid references games(id) on delete cascade,
  round integer not null,
  voter_id uuid references players(id) on delete cascade,
  target_id uuid references players(id) on delete cascade,
  vote_type text not null,
  is_public boolean default true,
  created_at timestamptz default now(),
  unique(game_id, round, voter_id, vote_type)
);

-- Rounds table
create table if not exists rounds (
  id uuid primary key default uuid_generate_v4(),
  game_id uuid references games(id) on delete cascade,
  round_number integer not null,
  murdered_player_id uuid references players(id) on delete set null,
  banished_player_id uuid references players(id) on delete set null,
  announcement text default null,
  vote_summary text default null,
  murder_skipped boolean default false,
  banishment_skipped boolean default false,
  revival_player_id uuid references players(id) on delete set null,
  revival_announcement text default null,
  created_at timestamptz default now()
);

-- Announcements table
create table if not exists announcements (
  id uuid primary key default uuid_generate_v4(),
  game_id uuid references games(id) on delete cascade,
  round integer not null default 0,
  content text not null,
  created_at timestamptz default now()
);

-- Confessionals table
create table if not exists confessionals (
  id uuid primary key default uuid_generate_v4(),
  game_id uuid references games(id) on delete cascade,
  player_id uuid references players(id) on delete cascade,
  round integer not null,
  content text not null,
  gm_response text default null,
  created_at timestamptz default now()
);

-- Enable RLS
alter table games enable row level security;
alter table players enable row level security;
alter table votes enable row level security;
alter table rounds enable row level security;
alter table announcements enable row level security;
alter table confessionals enable row level security;

-- Permissive policies (tighten in production)
create policy "games_all" on games for all using (true) with check (true);
create policy "players_all" on players for all using (true) with check (true);
create policy "votes_all" on votes for all using (true) with check (true);
create policy "rounds_all" on rounds for all using (true) with check (true);
create policy "announcements_all" on announcements for all using (true) with check (true);
create policy "confessionals_all" on confessionals for all using (true) with check (true);
