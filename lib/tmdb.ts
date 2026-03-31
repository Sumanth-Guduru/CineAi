const TMDB_KEY = process.env.NEXT_PUBLIC_TMDB_KEY
const BASE = 'https://api.themoviedb.org/3'
export const IMG_BASE = 'https://image.tmdb.org/t/p/w300'
export const BACKDROP_BASE = 'https://image.tmdb.org/t/p/w780'

export async function searchMovie(title: string) {
  const res = await fetch(`${BASE}/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(title)}`)
  const data = await res.json()
  return data.results?.[0] || null
}

export async function getMovieDetails(id: number) {
  const res = await fetch(`${BASE}/movie/${id}?api_key=${TMDB_KEY}&append_to_response=credits,videos,watch/providers`)
  return res.json()
}

export async function searchMovies(query: string) {
  const res = await fetch(`${BASE}/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(query)}&page=1`)
  const data = await res.json()
  return data.results || []
}

export async function discoverMovies({ genreId, era, minRating }: { genreId?: number; era?: string; minRating?: number }) {
  const params = new URLSearchParams()
  params.set('api_key', String(TMDB_KEY))
  params.set('page', '1')
  params.set('sort_by', 'popularity.desc')
  if (genreId) params.set('with_genres', String(genreId))
  if (minRating) params.set('vote_average.gte', String(minRating))

  if (era) {
    const now = new Date()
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

  const res = await fetch(`${BASE}/discover/movie?${params.toString()}`)
  const data = await res.json()
  return data.results || []
}

export async function getTrending() {
  const res = await fetch(`${BASE}/trending/movie/week?api_key=${TMDB_KEY}`)
  const data = await res.json()
  return data.results || []
}

export async function enrichWithTMDB(movie: any) {
  const result = await searchMovie(movie.title)
  if (!result) return movie
  return {
    ...movie,
    poster: result.poster_path ? IMG_BASE + result.poster_path : null,
    backdrop: result.backdrop_path ? BACKDROP_BASE + result.backdrop_path : null,
    tmdb_id: result.id,
    tmdb_rating: result.vote_average?.toFixed(1) || movie.rating,
    overview: result.overview || movie.description,
  }
}
