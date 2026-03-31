import { NextResponse } from 'next/server'

const TMDB_READ_TOKEN = process.env.TMDB_READ_TOKEN || process.env.NEXT_PUBLIC_TMDB_KEY
const BASE = 'https://api.themoviedb.org/3'

export async function GET(req: Request) {
  if (!TMDB_READ_TOKEN) return NextResponse.json({ error: 'Missing token' }, { status: 500 })
  const url = new URL(req.url)
  const type = url.searchParams.get('type') || 'trending'

  try {
    const endpoint = type === 'now_playing'
      ? `${BASE}/movie/now_playing?language=en-US&page=1`
      : `${BASE}/trending/movie/week?language=en-US`
    const res = await fetch(endpoint, { headers: { Authorization: `Bearer ${TMDB_READ_TOKEN}` } })
    const data = await res.json()
    return NextResponse.json({ results: data.results || [] })
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 502 })
  }
}
