import { NextResponse } from 'next/server'

const TMDB_READ_TOKEN = process.env.TMDB_READ_TOKEN || process.env.NEXT_PUBLIC_TMDB_KEY

export async function GET(req: Request) {
  if (!TMDB_READ_TOKEN) return NextResponse.json({ error: 'Missing TMDB read token' }, { status: 500 })
  const url = new URL(req.url)
  const language = url.searchParams.get('language') || 'en-US'

  try {
    const res = await fetch(`https://api.themoviedb.org/3/genre/movie/list?language=${language}`, {
      headers: { Authorization: `Bearer ${TMDB_READ_TOKEN}` }
    })
    const data = await res.json()
    const genres = (data.genres || [])

    const eras = ['2020s', '2010s', '2000s', '1990s', 'Classic']
    const ratings = ['9+', '8+', '7+']
    const platforms = ['Netflix', 'Prime', 'HBO Max', 'Disney+', 'Hulu', 'Apple TV+']

    return NextResponse.json({ genres, eras, ratings, platforms })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch from TMDB' }, { status: 502 })
  }
}
