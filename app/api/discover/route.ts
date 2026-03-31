import { NextResponse } from 'next/server'

const TMDB_READ_TOKEN = process.env.TMDB_READ_TOKEN || process.env.NEXT_PUBLIC_TMDB_KEY
const BASE = 'https://api.themoviedb.org/3'

export async function GET(req: Request) {
  if (!TMDB_READ_TOKEN) return NextResponse.json({ error: 'Missing TMDB read token' }, { status: 500 })
  const url = new URL(req.url)
  const params = new URLSearchParams()
  params.set('page', '1')
  params.set('sort_by', 'popularity.desc')
  params.set('language', url.searchParams.get('language') || 'en-US')

  const genreId = url.searchParams.get('genreId')
  const era = url.searchParams.get('era')
  const minRating = url.searchParams.get('minRating')

  if (genreId) params.set('with_genres', genreId)
  if (minRating) params.set('vote_average.gte', minRating)

  const originalLang = url.searchParams.get('with_original_language')
  if (originalLang) params.set('with_original_language', originalLang)

  if (era) {
    let gte = ''
    let lte = ''
    if (era === '2020s') { gte = '2020-01-01'; lte = '2029-12-31' }
    else if (era === '2010s') { gte = '2010-01-01'; lte = '2019-12-31' }
    else if (era === '2000s') { gte = '2000-01-01'; lte = '2009-12-31' }
    else if (era === '1990s') { gte = '1990-01-01'; lte = '1999-12-31' }
    else if (era === 'Classic') { gte = '1900-01-01'; lte = '1989-12-31' }
    if (gte) params.set('primary_release_date.gte', gte)
    if (lte) params.set('primary_release_date.lte', lte)
  }

  try {
    // Fetch pages 1 and 2 to get more movies for better deduplication
    const results = []
    for (let page = 1; page <= 2; page++) {
      params.set('page', String(page))
      const res = await fetch(`${BASE}/discover/movie?${params.toString()}`, {
        headers: { Authorization: `Bearer ${TMDB_READ_TOKEN}` }
      })
      const data = await res.json()
      results.push(...(data.results || []))
    }
    return NextResponse.json({ results, total_pages: 2, total_results: results.length })
  } catch (err) {
    return NextResponse.json({ error: 'TMDB request failed' }, { status: 502 })
  }
}
