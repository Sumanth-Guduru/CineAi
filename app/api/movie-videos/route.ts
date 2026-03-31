import { NextResponse } from 'next/server'

const TMDB_READ_TOKEN = process.env.TMDB_READ_TOKEN || process.env.NEXT_PUBLIC_TMDB_KEY
const BASE = 'https://api.themoviedb.org/3'

export async function GET(req: Request) {
  if (!TMDB_READ_TOKEN) return NextResponse.json({ error: 'Missing token' }, { status: 500 })
  const url = new URL(req.url)
  const movieId = url.searchParams.get('id')
  if (!movieId) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  try {
    const res = await fetch(`${BASE}/movie/${movieId}/videos?language=en-US`, {
      headers: { Authorization: `Bearer ${TMDB_READ_TOKEN}` }
    })
    const data = await res.json()
    const results = data.results || []
    const trailer =
      results.find((v: any) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
      results.find((v: any) => v.site === 'YouTube' && v.type === 'Trailer') ||
      results.find((v: any) => v.site === 'YouTube') ||
      null
    return NextResponse.json({ trailer: trailer ? { key: trailer.key, name: trailer.name } : null })
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 502 })
  }
}
