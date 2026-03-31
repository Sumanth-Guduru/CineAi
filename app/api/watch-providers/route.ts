import { NextResponse } from 'next/server'

const TMDB_READ_TOKEN = process.env.TMDB_READ_TOKEN || process.env.NEXT_PUBLIC_TMDB_KEY
const BASE = 'https://api.themoviedb.org/3'

export async function GET(req: Request) {
  if (!TMDB_READ_TOKEN) return NextResponse.json({ error: 'Missing token' }, { status: 500 })
  const url = new URL(req.url)
  const movieId = url.searchParams.get('id')
  if (!movieId) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  try {
    const res = await fetch(`${BASE}/movie/${movieId}/watch/providers`, {
      headers: { Authorization: `Bearer ${TMDB_READ_TOKEN}` }
    })
    const data = await res.json()
    // Prefer India, fallback to US
    const providers = data.results?.IN || data.results?.US || null
    return NextResponse.json({ providers })
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 502 })
  }
}
