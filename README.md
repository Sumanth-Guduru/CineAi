# CineAI — Your Personal Film Club

AI-powered movie recommendations with real TMDB posters, Supabase auth, watchlist sync, and social features.

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Add your Anthropic API key
Open `.env.local` and replace:
```
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```
Get your key at: https://console.anthropic.com

### 3. Run Supabase SQL
Go to your Supabase project → SQL Editor → paste and run:

```sql
create table profiles (
  id uuid references auth.users primary key,
  username text unique not null,
  avatar_url text,
  created_at timestamp default now()
);

create table watchlist (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  movie_id integer not null,
  title text,
  poster_path text,
  year text,
  genre text,
  rating text,
  watched boolean default false,
  user_rating integer,
  user_review text,
  added_at timestamp default now()
);

create table follows (
  follower_id uuid references profiles(id) on delete cascade,
  following_id uuid references profiles(id) on delete cascade,
  created_at timestamp default now(),
  primary key (follower_id, following_id)
);

alter table profiles enable row level security;
alter table watchlist enable row level security;
alter table follows enable row level security;

create policy "Public profiles" on profiles for select using (true);
create policy "Own profile" on profiles for all using (auth.uid() = id);
create policy "Own watchlist write" on watchlist for all using (auth.uid() = user_id);
create policy "Public watchlist read" on watchlist for select using (true);
create policy "Own follows" on follows for all using (auth.uid() = follower_id);
create policy "See follows" on follows for select using (true);
```

### 4. Start the app
```bash
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel (Free)
```bash
npm install -g vercel
vercel
```
Add your env vars in the Vercel dashboard.

## Features
- AI movie recommendations (Claude API)
- Real movie posters + search (TMDB API)
- Email auth + persistent watchlist (Supabase)
- Follow friends, see their activity
- Star ratings and reviews
- AI chat movie expert

## Stack
- Next.js 14
- TypeScript
- Tailwind CSS
- Supabase (auth + database)
- TMDB API (movies)
- Anthropic Claude API (AI)
