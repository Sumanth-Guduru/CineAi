import { NextResponse } from 'next/server'

const TMDB_READ_TOKEN = process.env.TMDB_READ_TOKEN || process.env.NEXT_PUBLIC_TMDB_KEY
const BASE = 'https://api.themoviedb.org/3'

export async function GET(req: Request) {
  if (!TMDB_READ_TOKEN) return NextResponse.json({ error: 'Missing TMDB read token' }, { status: 500 })
  const url = new URL(req.url)
  const query = url.searchParams.get('query')
  const language = url.searchParams.get('language') || 'en-US'

  if (!query) return NextResponse.json({ error: 'Query required' }, { status: 400 })

  const params = new URLSearchParams()
  params.set('query', query)
  params.set('language', language)
  params.set('page', '1')

  try {
    const res = await fetch(`${BASE}/search/movie?${params.toString()}`, {
      headers: { Authorization: `Bearer ${TMDB_READ_TOKEN}` }
    })
    const data = await res.json()
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: 'TMDB search failed' }, { status: 502 })
  }
}
