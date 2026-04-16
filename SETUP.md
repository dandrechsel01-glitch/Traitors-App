# The Council — Setup Guide

A cinematic, asynchronous social deduction game for 5–15 players.
Inspired by The Traitors & Mafia. Built with Next.js + Supabase.

---

## Quick Start

### 1. Prerequisites
- Node.js 18+
- A free Supabase project at https://supabase.com

### 2. Install dependencies
```
cd "Traitors App"
npm install
```

### 3. Set up Supabase

1. Create a new project at https://app.supabase.com
2. Go to **SQL Editor** and paste the contents of `supabase/schema.sql`
3. Run the SQL to create all tables and enable Row Level Security

### 4. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Find these in your Supabase project: **Settings → API**

### 5. Enable Supabase Realtime

In your Supabase dashboard:
- Go to **Database → Replication**
- Enable replication for: `games`, `players`, `votes`, `announcements`, `confessionals`

### 6. Run locally
```
npm run dev
```

Open http://localhost:3000

---

## Deploying to Vercel

1. Push your code to GitHub
2. Import the repo at https://vercel.com/new
3. Add all 3 environment variables in Vercel project settings
4. Deploy\!

---

## How to Run a Game

### Moderator Setup
1. Go to `/create` and fill in the game name, your name, and a password
2. You'll be redirected to the GM Dashboard at `/gm/[code]`
3. Share the join link with players: `your-domain.com/join/[code]`
4. Wait for players to join, then assign roles (Randomise or manually set each)
5. Click **Reveal Roles** to notify all players of their assignments
6. Click **Begin Night Phase** to start Round 1

### Weekly Cycle
| Day | Event |
|-----|-------|
| Monday 12:00 AM CST | Night phase opens — Traitors submit murder vote |
| Friday 12:00 AM CST | Day phase — murder announced, banishment voting opens |
| Sunday 11:59 PM CST | Voting closes — GM reviews and advances round |

### Game Flow
- **Night Phase**: Traitors secretly vote to murder a Faithful via the app
- **Day Phase**: GM posts murder announcement; players discuss on Messenger
- **Vote Phase**: All alive players cast a public banishment vote in-app
- **GM Advances**: GM confirms banishment and starts the next round

---

## Architecture

```
app/
  page.tsx              — Landing page
  create/page.tsx       — Create a new game (Moderator)
  join/page.tsx         — Enter a game code
  join/[gameCode]/      — Join a specific game (Players)
  play/[gameCode]/[playerId]/  — Player view (main gameplay)
  gm/[gameCode]/        — GM Dashboard (password protected)
  api/                  — Next.js API routes

components/
  CountdownTimer.tsx    — Live phase countdown
  RoleReveal.tsx        — Dramatic full-screen role reveal
  VoteTally.tsx         — Real-time vote display

lib/
  supabase.ts           — Supabase client
  supabaseAdmin.ts      — Admin client (server-side)
  types.ts              — TypeScript interfaces
  gameCode.ts           — Game code generator
  schedule.ts           — CST weekly schedule logic

supabase/
  schema.sql            — Full database schema
```

---

## Special Roles (Optional)

Enable in game creation. Moderator can then assign:
- **Detective** — Can investigate one player per game; GM confirms Traitor/Faithful
- **Shield** — Immune to one night murder (GM alerts and can block the kill)

---

## Tips for Moderators
- Post atmospheric murder announcements to build drama
- Use the Confessional feature to let players send private tips
- Use "Skip murder" in early rounds if Traitors are too obvious
- The role reveal screen shows automatically — players just need to open the app
- Revive a player mid-game with a custom announcement for extra drama
