'use client'
import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { IMG_BASE } from '@/lib/tmdb'

const STREAM_STYLES: Record<string, string> = {
  'Netflix': 'bg-red-950 text-red-400',
  'Prime': 'bg-blue-950 text-blue-400',
  'HBO Max': 'bg-purple-950 text-purple-400',
  'Disney+': 'bg-blue-950 text-blue-300',
  'Hulu': 'bg-green-950 text-green-400',
  'Apple TV+': 'bg-gray-900 text-gray-400',
}

const TABS = [
  { id: 'discover',  label: '🎬 Discover' },
  { id: 'search',    label: '🔍 Search' },
  { id: 'watchlist', label: '♥ Watchlist' },
  { id: 'friends',   label: '👥 Friends' },
  { id: 'chat',      label: '💬 Chat' },
]

async function callClaude(prompt: string, tokens = 1000, system?: string, messages?: any[]) {
  const res = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, max_tokens: tokens, system, messages }),
  })
  return res.json()
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function Toast({ message, type = 'success' }: { message: string; type?: 'success' | 'error' | 'info' }) {
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full text-sm font-medium shadow-xl animate-fade"
      style={{
        background: type === 'success' ? '#0d2b1a' : type === 'error' ? '#2b0d0d' : 'var(--surface2)',
        border: `1px solid ${type === 'success' ? 'var(--green)' : type === 'error' ? 'var(--red)' : 'var(--border)'}`,
        color: type === 'success' ? 'var(--green)' : type === 'error' ? 'var(--red)' : 'var(--text)',
        whiteSpace: 'nowrap',
      }}>
      {type === 'success' ? '✓ ' : type === 'error' ? '✕ ' : ''}{message}
    </div>
  )
}

// ─── SKELETON ──────────────────────────────────────────────────────────────────
function SkeletonRow() {
  return (
    <div className="mb-8">
      <div className="skeleton h-5 w-36 rounded mb-3 mx-4" />
      <div className="flex gap-2 overflow-hidden px-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex-shrink-0 w-40 sm:w-44 md:w-56 lg:w-64 skeleton rounded-lg" style={{ aspectRatio: '2/3' }} />
        ))}
      </div>
    </div>
  )
}

// ─── MOVIE DETAIL MODAL ────────────────────────────────────────────────────────
function MovieModal({ movie: initialMovie, onClose, onAdd, inWatchlist }: {
  movie: any; onClose: () => void; onAdd: (m: any) => void; inWatchlist: (title: string) => boolean
}) {
  const [movie, setMovie] = useState(initialMovie)
  const [added, setAdded] = useState(inWatchlist(initialMovie.title))
  const [trailer, setTrailer] = useState<{ key: string; name: string } | null>(null)
  const [similar, setSimilar] = useState<any[]>([])
  const [loadingSimilar, setLoadingSimilar] = useState(false)
  const [providers, setProviders] = useState<{ flatrate?: any[]; rent?: any[]; buy?: any[]; link?: string } | null>(null)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', handler); document.body.style.overflow = '' }
  }, [onClose])

  useEffect(() => {
    setAdded(inWatchlist(movie.title))
    if (!movie.tmdb_id) return
    setTrailer(null); setSimilar([]); setLoadingSimilar(true); setProviders(null)

    fetch(`/api/movie-videos?id=${movie.tmdb_id}`)
      .then(r => r.json()).then(d => { if (d.trailer) setTrailer(d.trailer) }).catch(() => {})

    fetch(`/api/watch-providers?id=${movie.tmdb_id}`)
      .then(r => r.json()).then(d => { if (d.providers) setProviders(d.providers) }).catch(() => {})

    fetch(`/api/similar?id=${movie.tmdb_id}`)
      .then(r => r.json()).then(d => {
        setSimilar((d.results || []).slice(0, 8).map((t: any) => ({
          title: t.title, year: t.release_date?.slice(0, 4) || '', genre: '',
          rating: t.vote_average?.toFixed(1) || 'N/A',
          poster: t.poster_path ? IMG_BASE + t.poster_path : null,
          backdrop: t.backdrop_path ? `https://image.tmdb.org/t/p/w1280${t.backdrop_path}` : null,
          tmdb_id: t.id, tmdb_rating: t.vote_average?.toFixed(1), description: t.overview, streaming: [],
        })))
      }).catch(() => {}).finally(() => setLoadingSimilar(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movie.tmdb_id])

  return (
    <div className="modal-overlay fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      style={{ background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <div className="modal-slide-up w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl overflow-y-auto"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', maxHeight: '90dvh' }}
        onClick={e => e.stopPropagation()}>

        <div className="sm:hidden w-10 h-1 rounded-full mx-auto mt-3" style={{ background: 'var(--surface3)' }} />

        {movie.backdrop ? (
          <div className="relative w-full flex-shrink-0" style={{ aspectRatio: '16/9' }}>
            <Image src={movie.backdrop} alt={movie.title} fill className="object-cover" sizes="100vw" />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.1) 40%, var(--surface))' }} />
            <button onClick={onClose} className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: 'rgba(0,0,0,0.65)', border: 'none', cursor: 'pointer', color: '#fff', fontSize: 22 }}>×</button>
          </div>
        ) : (
          <div className="flex justify-end p-4">
            <button onClick={onClose} className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: 'var(--surface2)', border: 'none', cursor: 'pointer', color: 'var(--text)', fontSize: 22 }}>×</button>
          </div>
        )}

        <div className="p-5 pt-4">
          <h2 className="font-display text-2xl font-bold mb-2 leading-tight" style={{ color: 'var(--text)' }}>{movie.title}</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            {(movie.tmdb_rating || movie.rating) && (
              <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ background: '#1a1500', color: 'var(--accent)' }}>★ {movie.tmdb_rating || movie.rating}</span>
            )}
            {movie.year && <span className="text-xs px-2.5 py-1 rounded-full" style={{ background: 'var(--surface2)', color: 'var(--muted)' }}>{movie.year}</span>}
            {movie.genre && <span className="text-xs px-2.5 py-1 rounded-full" style={{ background: 'var(--surface2)', color: 'var(--muted)' }}>{movie.genre}</span>}
            {(movie.streaming || []).slice(0, 3).map((s: string) => (
              <span key={s} className={`text-xs px-2.5 py-1 rounded-full ${STREAM_STYLES[s] || ''}`}>{s}</span>
            ))}
          </div>

          {movie.why && (
            <p className="text-xs italic mb-3 px-3 py-2 rounded-xl" style={{ color: 'var(--accent2)', background: 'rgba(192,132,252,0.08)', border: '1px solid rgba(192,132,252,0.15)' }}>
              ✨ {movie.why}
            </p>
          )}

          {(movie.overview || movie.description) && (
            <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--muted)', lineHeight: 1.75 }}>
              {movie.overview || movie.description}
            </p>
          )}

          {/* Where to Watch */}
          {providers && (providers.flatrate?.length || providers.rent?.length) ? (
            <div className="mb-5 rounded-xl p-3" style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--muted)' }}>Where to Watch</p>
                {providers.link && (
                  <a href={providers.link} target="_blank" rel="noopener noreferrer"
                    className="text-xs" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
                    All options ↗
                  </a>
                )}
              </div>

              {providers.flatrate?.length ? (
                <div className="mb-2">
                  <p className="text-xs mb-1.5" style={{ color: 'var(--green)' }}>Streaming</p>
                  <div className="flex flex-wrap gap-2">
                    {providers.flatrate.map((p: any) => (
                      <div key={p.provider_id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg"
                        style={{ background: 'var(--surface3)', border: '1px solid var(--border)' }}>
                        {p.logo_path && (
                          <div className="relative w-5 h-5 rounded flex-shrink-0 overflow-hidden">
                            <Image src={`https://image.tmdb.org/t/p/w92${p.logo_path}`} alt={p.provider_name} fill className="object-cover rounded" sizes="20px" />
                          </div>
                        )}
                        <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>{p.provider_name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {providers.rent?.length ? (
                <div>
                  <p className="text-xs mb-1.5" style={{ color: 'var(--muted)' }}>Rent / Buy</p>
                  <div className="flex flex-wrap gap-2">
                    {(providers.rent || []).slice(0, 4).map((p: any) => (
                      <div key={p.provider_id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg"
                        style={{ background: 'var(--surface3)', border: '1px solid var(--border)' }}>
                        {p.logo_path && (
                          <div className="relative w-5 h-5 rounded flex-shrink-0 overflow-hidden">
                            <Image src={`https://image.tmdb.org/t/p/w92${p.logo_path}`} alt={p.provider_name} fill className="object-cover rounded" sizes="20px" />
                          </div>
                        )}
                        <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>{p.provider_name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : providers !== null ? (
            <div className="mb-5 px-3 py-2.5 rounded-xl text-xs" style={{ background: 'var(--surface2)', color: 'var(--muted)', border: '1px solid var(--border)' }}>
              Not available for streaming in your region yet.
            </div>
          ) : null}

          <div className="flex gap-2 mb-5">
            <button onClick={() => { onAdd(movie); setAdded(true) }}
              className="flex-1 py-3 rounded-xl text-sm font-semibold transition-all"
              style={{ background: added ? 'transparent' : 'var(--accent)', color: added ? 'var(--accent)' : '#000', border: added ? '1px solid var(--accent)' : 'none', cursor: 'pointer' }}>
              {added ? '✓ In Watchlist' : '+ Add to Watchlist'}
            </button>
            {trailer && (
              <a href={`https://www.youtube.com/watch?v=${trailer.key}`} target="_blank" rel="noopener noreferrer"
                className="flex-1 py-3 rounded-xl text-sm font-semibold text-center flex items-center justify-center gap-1.5"
                style={{ background: '#1a0000', color: '#ff4444', border: '1px solid rgba(255,68,68,0.3)', textDecoration: 'none' }}>
                ▶ Trailer
              </a>
            )}
          </div>

          {(loadingSimilar || similar.length > 0) && (
            <div>
              <p className="text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--muted)' }}>Similar Movies</p>
              {loadingSimilar ? (
                <div className="flex gap-2 overflow-hidden">
                  {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton flex-shrink-0 w-20 h-28 rounded-lg" />)}
                </div>
              ) : (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {similar.map((m, i) => (
                    <div key={i} className="flex-shrink-0 w-20 cursor-pointer group" onClick={() => { setMovie(m); setTrailer(null); setSimilar([]); setProviders(null); setAdded(inWatchlist(m.title)) }}>
                      <div className="relative rounded-lg overflow-hidden mb-1" style={{ aspectRatio: '2/3', background: 'var(--surface2)' }}>
                        {m.poster
                          ? <Image src={m.poster} alt={m.title} fill className="object-cover group-hover:opacity-75 transition-opacity" sizes="80px" />
                          : <div className="w-full h-full flex items-center justify-center text-xs" style={{ color: 'var(--muted)' }}>🎬</div>}
                      </div>
                      <p className="text-xs line-clamp-2 leading-tight" style={{ color: 'var(--muted)' }}>{m.title}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── AUTH ────────────────────────────────────────────────────────────────────
function AuthScreen({ onAuth }: { onAuth: (user: any, profile: any) => void }) {
  const [tab, setTab] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [username, setUsername] = useState('')
  const [msg, setMsg] = useState('')
  const [ok, setOk] = useState(false)
  const [loading, setLoading] = useState(false)

  const doLogin = async () => {
    if (!email || !pass) { setMsg('Please fill in all fields'); setOk(false); return }
    setLoading(true); setMsg('Signing in...'); setOk(true)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass })
    if (error) { setMsg(error.message); setOk(false); setLoading(false); return }
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single()
    onAuth(data.user, profile); setLoading(false)
  }

  const doSignup = async () => {
    if (!username || !email || !pass) { setMsg('Please fill in all fields'); setOk(false); return }
    if (username.length < 3) { setMsg('Username must be 3+ characters'); setOk(false); return }
    setLoading(true); setMsg('Creating account...'); setOk(true)
    const { data, error } = await supabase.auth.signUp({ email, password: pass })
    if (error) { setMsg(error.message); setOk(false); setLoading(false); return }
    const { error: pe } = await supabase.from('profiles').insert({ id: data.user!.id, username: username.toLowerCase() })
    if (pe) { setMsg('Username taken: ' + pe.message); setOk(false); setLoading(false); return }
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user!.id).single()
    onAuth(data.user, profile); setLoading(false)
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-4 py-8"
      style={{ background: 'var(--bg)', paddingTop: 'max(2rem, env(safe-area-inset-top))' }}>
      <div className="mb-8 text-center">
        <div className="text-5xl mb-3">🎬</div>
        <h1 className="font-display text-5xl mb-2" style={{ color: 'var(--accent)' }}>CineAI</h1>
        <p className="text-xs tracking-widest uppercase" style={{ color: 'var(--muted)' }}>Your Personal Film Club</p>
      </div>
      <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="flex mb-6" style={{ borderBottom: '1px solid var(--border)' }}>
          {(['login', 'signup'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className="flex-1 pb-3 text-sm capitalize transition-colors"
              style={{ background: 'none', border: 'none', borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent', color: tab === t ? 'var(--accent)' : 'var(--muted)', cursor: 'pointer', marginBottom: -1 }}>
              {t === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {tab === 'signup' && (
            <div>
              <label className="text-xs mb-1 block" style={{ color: 'var(--muted)' }}>Username</label>
              <input className="w-full px-3 py-2 text-sm" value={username} onChange={e => setUsername(e.target.value)} placeholder="moviebuff42" />
            </div>
          )}
          <div>
            <label className="text-xs mb-1 block" style={{ color: 'var(--muted)' }}>Email</label>
            <input className="w-full px-3 py-2 text-sm" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com"
              onKeyDown={e => e.key === 'Enter' && (tab === 'login' ? doLogin() : doSignup())} />
          </div>
          <div>
            <label className="text-xs mb-1 block" style={{ color: 'var(--muted)' }}>Password</label>
            <input className="w-full px-3 py-2 text-sm" type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••"
              onKeyDown={e => e.key === 'Enter' && (tab === 'login' ? doLogin() : doSignup())} />
          </div>
          <button onClick={tab === 'login' ? doLogin : doSignup} disabled={loading}
            className="w-full py-3 rounded-xl text-sm font-medium mt-1 transition-opacity"
            style={{ background: 'var(--accent)', color: '#000', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.6 : 1 }}>
            {tab === 'login' ? 'Sign In' : 'Create Account'}
          </button>
          {msg && <p className="text-xs text-center mt-1" style={{ color: ok ? 'var(--green)' : 'var(--red)' }}>{msg}</p>}
        </div>
      </div>
      <p className="text-xs mt-6 tracking-widest" style={{ color: 'var(--muted)' }}>Discover · Save · Share · Chat</p>
    </div>
  )
}

// ─── MOVIE CARD ───────────────────────────────────────────────────────────────
function MovieCard({ movie, onAdd, inWL, onClick }: {
  movie: any; onAdd: (m: any) => void; inWL: boolean; onClick: (m: any) => void
}) {
  const [stars, setStars] = useState(movie.user_rating || 0)
  const [added, setAdded] = useState(inWL)

  return (
    <div className="rounded-2xl overflow-hidden mb-3 card-enter" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex cursor-pointer" onClick={() => onClick(movie)}>
        <div className="flex-shrink-0 relative w-24 md:w-32 hover:opacity-85 transition-opacity" style={{ minHeight: 144, background: 'var(--surface2)' }}>
          {movie.poster
            ? <Image src={movie.poster} alt={movie.title} fill style={{ objectFit: 'cover' }} sizes="(min-width: 768px) 128px, 96px" />
            : <div className="w-full h-36 flex items-center justify-center text-3xl">🎬</div>}
        </div>
        <div className="flex-1 p-3 min-w-0">
          <div className="font-display text-sm leading-tight mb-1" style={{ color: 'var(--text)' }}>{movie.title}</div>
          <div className="text-xs mb-2" style={{ color: 'var(--muted)' }}>{movie.year}</div>
          <div className="flex flex-wrap gap-1 mb-2">
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#1a1500', color: 'var(--accent)' }}>★ {movie.tmdb_rating || movie.rating}</span>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface3)', color: 'var(--muted)' }}>{movie.genre}</span>
          </div>
          <p className="text-xs leading-relaxed mb-1 line-clamp-3" style={{ color: 'var(--muted)' }}>{movie.overview || movie.description}</p>
          {movie.why && <p className="text-xs italic" style={{ color: 'var(--accent2)' }}>✨ {movie.why}</p>}
        </div>
      </div>
      <div className="flex items-center gap-0.5 px-3 py-2" style={{ borderTop: '1px solid var(--border)' }}>
        {[1, 2, 3, 4, 5].map(s => (
          <button key={s} type="button" onClick={() => setStars(s)}
            className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg"
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: s <= stars ? 'var(--accent)' : 'var(--surface3)' }}>
            {s <= stars ? '★' : '☆'}
          </button>
        ))}
        <span className="text-xs ml-1" style={{ color: 'var(--muted)' }}>{stars ? `${stars}/5` : 'Rate it'}</span>
      </div>
      <div className="flex gap-2 px-3 pb-3">
        <button onClick={() => { onAdd(movie); setAdded(true) }} className="flex-1 py-2 rounded-xl text-xs transition-all"
          style={{ background: added ? 'var(--surface2)' : 'transparent', border: `1px solid ${added ? 'var(--accent)' : 'var(--border)'}`, color: added ? 'var(--accent)' : 'var(--muted)', cursor: 'pointer' }}>
          {added ? '✓ In Watchlist' : '+ Watchlist'}
        </button>
        <button onClick={() => onClick(movie)} className="flex-1 py-2 rounded-xl text-xs"
          style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer' }}>
          More Info ↗
        </button>
      </div>
    </div>
  )
}

// ─── DISCOVER ─────────────────────────────────────────────────────────────────
function Discover({ watchlist, onAdd, onOpenDetail }: {
  watchlist: any[]; onAdd: (m: any) => void; onOpenDetail: (m: any) => void
}) {
  const [selectedLanguage, setSelectedLanguage] = useState('all')
  const [genresList, setGenresList] = useState<any[]>([])
  const [rawMovies, setRawMovies] = useState<Record<string, any[]>>({ action: [], drama: [], comedy: [], romance: [], horror: [], thriller: [] })
  const [categorizedMovies, setCategorizedMovies] = useState<Record<string, any[]>>({ action: [], drama: [], comedy: [], romance: [], horror: [], thriller: [] })
  const [loading, setLoading] = useState(false)
  const [featured, setFeatured] = useState<any>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [forYou, setForYou] = useState<any[]>([])
  const [forYouLoading, setForYouLoading] = useState(false)
  const [forYouError, setForYouError] = useState('')
  const scrollRefs = useRef<Record<string, HTMLDivElement | null>>({})

  useEffect(() => {
    fetch('/api/filters?language=en-US').then(r => r.json()).then(d => {
      if (d.genres) setGenresList(d.genres)
    }).catch(() => setFetchError('Failed to load filters'))
  }, [])

  const mapMovies = (raw: any[], genreName: string, seenIds: Set<number>) =>
    raw.filter((t: any) => !seenIds.has(t.id)).slice(0, 24).map((t: any) => {
      seenIds.add(t.id)
      return {
        title: t.title, year: t.release_date?.slice(0, 4) || '', genre: genreName,
        rating: t.vote_average?.toFixed(1) || 'N/A', description: t.overview,
        poster: t.poster_path ? IMG_BASE + t.poster_path : null,
        backdrop: t.backdrop_path ? `https://image.tmdb.org/t/p/w1280${t.backdrop_path}` : null,
        tmdb_id: t.id, tmdb_rating: t.vote_average?.toFixed(1), streaming: [],
      }
    })

  const GENRE_LIST = [
    { id: 28, name: 'Action' }, { id: 18, name: 'Drama' }, { id: 35, name: 'Comedy' },
    { id: 10749, name: 'Romance' }, { id: 27, name: 'Horror' }, { id: 53, name: 'Thriller' },
  ]

  const fetchAllGenres = async (lang: string) => {
    setLoading(true)
    const langMap: Record<string, string> = { te: 'te', hi: 'hi', en: 'en' }
    const origLang = lang === 'indian' ? 'te|hi|ta|kn|ml' : langMap[lang] || ''

    const results = await Promise.all(GENRE_LIST.map(async g => {
      try {
        const params = new URLSearchParams({ genreId: String(g.id), language: 'en-US' })
        if (origLang) params.set('with_original_language', origLang)
        const res = await fetch(`/api/discover?${params}`)
        const data = await res.json()
        return { name: g.name, raw: data.results || [] }
      } catch { return { name: g.name, raw: [] } }
    }))

    const seenIds = new Set<number>()
    const newRaw: Record<string, any[]> = {}
    const newCat: Record<string, any[]> = {}

    results.forEach(({ name, raw }) => {
      const key = name.toLowerCase()
      // For 'all', store raw for future client-side re-filter; for specific lang, raw IS already filtered
      newRaw[key] = raw
      newCat[key] = mapMovies(raw, name, seenIds)
    })

    setRawMovies(newRaw)
    setCategorizedMovies(newCat)
    // Update featured to first movie of new language set
    const first = Object.values(newCat).find(arr => arr.length > 0)?.[0] || null
    if (first) setFeatured(first)
    setLoading(false)
  }

  useEffect(() => {
    if (genresList.length > 0) fetchAllGenres('all')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genresList])

  useEffect(() => {
    if (!genresList.length) return
    if (selectedLanguage === 'all') {
      // Client-side re-filter from cached raw (already fetched without lang filter)
      const seenIds = new Set<number>()
      const newCat = Object.entries(rawMovies).reduce((acc, [genre, raw]) => {
        const mapped = mapMovies(raw as any[], genre.charAt(0).toUpperCase() + genre.slice(1), seenIds)
        return { ...acc, [genre]: mapped }
      }, {})
      setCategorizedMovies(newCat)
      const first = Object.values(newCat as Record<string, any[]>).find(arr => arr.length > 0)?.[0] || null
      if (first) setFeatured(first)
    } else {
      // Re-fetch from TMDB with original_language filter for accurate results
      fetchAllGenres(selectedLanguage)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage])

  const getAIPicks = async () => {
    if (!watchlist.length) { setForYouError('Add some movies to your watchlist first!'); return }
    setForYouLoading(true); setForYouError(''); setForYou([])
    try {
      const titles = watchlist.slice(0, 12).map(m => `${m.title} (${m.year})`).join(', ')
      const data = await callClaude(
        `I love these movies: ${titles}. Recommend 6 movies I should watch next that aren't in my list. Return ONLY a JSON array, no other text: [{"title":"Movie Name","year":2023,"reason":"One sentence why I would love it"}]`,
        800, 'You are a movie recommendation engine. Return only valid JSON arrays with no markdown or extra text.'
      )
      const text = data.content?.[0]?.text || ''
      const match = text.match(/\[[\s\S]*\]/)
      if (!match) throw new Error('No recommendations returned')
      const recs: any[] = JSON.parse(match[0])
      const enriched = await Promise.all(recs.map(async (r: any) => {
        try {
          const res = await fetch(`/api/search?query=${encodeURIComponent(r.title)}&language=en-US`)
          const d = await res.json()
          const t = (d.results || []).find((x: any) => x.title?.toLowerCase() === r.title.toLowerCase()) || d.results?.[0]
          if (!t) return null
          return {
            title: t.title, year: t.release_date?.slice(0, 4) || r.year, genre: 'AI Pick',
            rating: t.vote_average?.toFixed(1) || 'N/A', description: t.overview,
            poster: t.poster_path ? IMG_BASE + t.poster_path : null,
            backdrop: t.backdrop_path ? `https://image.tmdb.org/t/p/w1280${t.backdrop_path}` : null,
            tmdb_id: t.id, tmdb_rating: t.vote_average?.toFixed(1), streaming: [], why: r.reason,
          }
        } catch { return null }
      }))
      setForYou(enriched.filter(Boolean))
    } catch (e: any) {
      const isAuthError = e.message?.includes('key') || e.message?.includes('auth') || e.message?.includes('API')
      setForYouError(isAuthError
        ? 'Add your Anthropic API key in .env.local to enable AI picks.'
        : 'Could not get recommendations. Try again.')
    } finally { setForYouLoading(false) }
  }

  const scroll = (cat: string, dir: 'left' | 'right') => {
    const ref = scrollRefs.current[cat]
    if (ref) ref.scrollBy({ left: dir === 'left' ? -Math.max(400, ref.clientWidth * 0.9) : Math.max(400, ref.clientWidth * 0.9), behavior: 'smooth' })
  }

  const MovieRow = ({ category, title }: { category: string; title: string }) => {
    const movies = categorizedMovies[category] || []
    if (!movies.length) return null
    return (
      <div className="mb-8">
        <h3 className="text-lg font-bold mb-3 px-4" style={{ color: 'var(--text)' }}>{title}</h3>
        <div className="relative">
          <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory md:snap-none pb-1"
            ref={el => { scrollRefs.current[category] = el }}>
            {movies.map((m, i) => (
              <div key={i} className="flex-shrink-0 w-40 sm:w-44 md:w-56 lg:w-64 snap-start cursor-pointer group transition-transform active:scale-[0.97] md:hover:scale-105"
                onClick={() => onOpenDetail(m)}>
                <div className="relative rounded-lg overflow-hidden" style={{ background: 'var(--surface)', aspectRatio: '2/3' }}>
                  {m.poster
                    ? <Image src={m.poster} alt={m.title} fill className="object-cover group-hover:opacity-75 transition-opacity" sizes="(min-width: 1024px) 256px, (min-width: 768px) 224px, 176px" />
                    : <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--muted)' }}>🎬</div>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                    <p className="text-xs font-bold text-white mb-1 line-clamp-2">{m.title}</p>
                    <span className="text-yellow-400 text-xs">★ {m.rating}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button type="button" aria-label="Scroll left" onClick={() => scroll(category, 'left')}
            className="hidden md:flex absolute left-1 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center bg-black/70 hover:bg-black/90 text-white rounded-full z-10 transition-colors">‹</button>
          <button type="button" aria-label="Scroll right" onClick={() => scroll(category, 'right')}
            className="hidden md:flex absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 items-center justify-center bg-black/70 hover:bg-black/90 text-white rounded-full z-10 transition-colors">›</button>
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-y-auto min-h-0" style={{ flex: 1, background: 'var(--bg)' }}>
      <div className="mx-auto max-w-screen-2xl px-3 sm:px-6">

        {/* Hero */}
        {featured && (
          <div className="relative h-52 sm:h-72 md:h-96 mb-6 overflow-hidden rounded-xl" style={{ background: 'var(--surface2)' }}>
            {featured.backdrop && <Image src={featured.backdrop} alt={featured.title} fill className="object-cover" sizes="100vw" priority />}
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent flex flex-col justify-end p-4 sm:p-6 md:p-8">
              <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-bold mb-2 text-white leading-tight line-clamp-2"
                style={{ textShadow: '2px 2px 12px rgba(0,0,0,0.9)' }}>{featured.title}</h1>
              <p className="text-xs sm:text-sm text-gray-200 mb-3 max-w-2xl line-clamp-2">{featured.description}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => onAdd(featured)}
                  className="px-4 sm:px-6 py-2.5 rounded-lg font-semibold text-xs min-h-[44px] sm:min-h-0 inline-flex items-center"
                  style={{ background: 'var(--accent)', color: '#000', border: 'none', cursor: 'pointer' }}>+ Add to Watchlist</button>
                <button type="button" onClick={() => onOpenDetail(featured)}
                  className="px-4 sm:px-6 py-2.5 rounded-lg font-semibold text-xs min-h-[44px] sm:min-h-0 inline-flex items-center"
                  style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', cursor: 'pointer', backdropFilter: 'blur(4px)' }}>More Info</button>
              </div>
            </div>
          </div>
        )}

        {/* AI For You */}
        <div className="px-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-base font-bold" style={{ color: 'var(--text)' }}>✨ For You</p>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>AI picks based on your watchlist</p>
            </div>
            <button onClick={getAIPicks} disabled={forYouLoading}
              className="px-4 py-2 rounded-xl text-xs font-medium transition-all"
              style={{ background: forYouLoading ? 'var(--surface2)' : 'var(--accent)', color: forYouLoading ? 'var(--muted)' : '#000', border: 'none', cursor: forYouLoading ? 'not-allowed' : 'pointer', opacity: forYouLoading ? 0.7 : 1 }}>
              {forYouLoading ? 'Thinking...' : forYou.length ? 'Refresh' : 'Get AI Picks'}
            </button>
          </div>
          {forYouError && (
            <p className="text-xs px-3 py-2 rounded-xl mb-2" style={{ color: 'var(--red)', background: 'rgba(224,82,82,0.08)', border: '1px solid rgba(224,82,82,0.2)' }}>{forYouError}</p>
          )}
          {forYouLoading && (
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="flex-shrink-0 w-40 skeleton rounded-lg" style={{ aspectRatio: '2/3' }} />)}
            </div>
          )}
          {!forYouLoading && forYou.length > 0 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {forYou.map((m, i) => (
                <div key={i} className="flex-shrink-0 w-40 cursor-pointer group" onClick={() => onOpenDetail(m)}>
                  <div className="relative rounded-lg overflow-hidden mb-2" style={{ aspectRatio: '2/3', background: 'var(--surface2)' }}>
                    {m.poster
                      ? <Image src={m.poster} alt={m.title} fill className="object-cover group-hover:opacity-75 transition-opacity" sizes="160px" />
                      : <div className="w-full h-full flex items-center justify-center">🎬</div>}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
                      <p className="text-xs font-bold text-white line-clamp-2">{m.title}</p>
                    </div>
                    <div className="absolute top-2 right-2">
                      <span className="text-xs px-1.5 py-0.5 rounded-full font-bold" style={{ background: 'var(--accent)', color: '#000' }}>AI</span>
                    </div>
                  </div>
                  {m.why && <p className="text-xs leading-tight line-clamp-2 italic" style={{ color: 'var(--muted)' }}>{m.why}</p>}
                </div>
              ))}
            </div>
          )}
          {!forYouLoading && forYou.length === 0 && !forYouError && (
            <div className="rounded-xl p-4 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>Save a few movies to your watchlist, then get personalized AI recommendations.</p>
            </div>
          )}
        </div>

        {/* Language Selector */}
        <div className="px-4 mb-6">
          <p className="text-xs uppercase tracking-wider mb-3" style={{ color: 'var(--muted)' }}>Browse by Language</p>
          <div className="flex gap-2 flex-wrap">
            {['all', 'te', 'hi', 'en', 'indian'].map(lang => {
              const labels: Record<string, string> = { all: 'All', te: 'Telugu', hi: 'Hindi', en: 'English', indian: 'All Indian' }
              return (
                <button key={lang} onClick={() => setSelectedLanguage(lang)}
                  className="px-4 py-2 rounded-full text-xs font-medium transition-all"
                  style={{ background: selectedLanguage === lang ? 'var(--accent)' : 'rgba(255,255,255,0.08)', border: `1px solid ${selectedLanguage === lang ? 'var(--accent)' : 'rgba(255,255,255,0.15)'}`, color: selectedLanguage === lang ? '#000' : 'var(--text)', cursor: 'pointer' }}>
                  {labels[lang]}
                </button>
              )
            })}
          </div>
        </div>

        {loading && <div className="px-4 pb-8"><SkeletonRow /><SkeletonRow /><SkeletonRow /></div>}
        {!loading && (
          <div className="px-4 pb-8">
            <MovieRow category="action" title="Trending Action" />
            <MovieRow category="drama" title="Drama Picks" />
            <MovieRow category="comedy" title="Comedy Favorites" />
            <MovieRow category="romance" title="Romantic Stories" />
            <MovieRow category="horror" title="Thrilling Horrors" />
            <MovieRow category="thriller" title="Edge of Your Seat" />
          </div>
        )}
      </div>
      {fetchError && (
        <div className="mx-4 p-3 rounded-xl mb-4" style={{ background: '#330000', border: '1px solid #FF4444' }}>
          <div className="text-xs text-red-400">Error: {fetchError}</div>
        </div>
      )}
    </div>
  )
}

// ─── SEARCH ───────────────────────────────────────────────────────────────────
function Search({ watchlist, onAdd, onOpenDetail }: {
  watchlist: any[]; onAdd: (m: any) => void; onOpenDetail: (m: any) => void
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [rawResults, setRawResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState('all')
  const [error, setError] = useState<string | null>(null)
  const debounce = useRef<any>(null)

  const filterByLanguage = (movies: any[], lang: string) => {
    if (lang === 'all') return movies
    if (lang === 'indian') return movies.filter((m: any) => ['te', 'hi', 'ta', 'kn', 'ml'].includes(m.original_language))
    const map: Record<string, string> = { te: 'te', hi: 'hi', en: 'en' }
    return movies.filter((m: any) => m.original_language === (map[lang] || lang))
  }

  const mapResult = (t: any) => ({
    title: t.title, year: t.release_date?.slice(0, 4) || '', genre: 'Movie',
    rating: t.vote_average?.toFixed(1) || 'N/A', description: t.overview,
    poster: t.poster_path ? IMG_BASE + t.poster_path : null,
    backdrop: t.backdrop_path ? `https://image.tmdb.org/t/p/w1280${t.backdrop_path}` : null,
    tmdb_id: t.id, tmdb_rating: t.vote_average?.toFixed(1), streaming: [],
  })

  useEffect(() => {
    if (rawResults.length > 0) setResults(filterByLanguage(rawResults, selectedLanguage).slice(0, 15).map(mapResult))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLanguage])

  const handleInput = (q: string) => {
    setQuery(q); clearTimeout(debounce.current)
    if (q.length < 2) { setResults([]); setRawResults([]); setError(null); return }
    setLoading(true); setError(null)
    debounce.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?query=${encodeURIComponent(q)}&language=en-US`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        const raw = data.results || []
        setRawResults(raw)
        setResults(filterByLanguage(raw, selectedLanguage).slice(0, 15).map(mapResult))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to search')
        setResults([]); setRawResults([])
      } finally { setLoading(false) }
    }, 600)
  }

  return (
    <div className="p-4 overflow-y-auto min-h-0" style={{ flex: 1 }}>
      <h2 className="font-display text-xl mb-1" style={{ color: 'var(--text)' }}>Search</h2>
      <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>Find any movie from TMDB&apos;s database</p>
      <div className="flex gap-2 mb-3 flex-wrap">
        {['all', 'te', 'hi', 'en', 'indian'].map(lang => {
          const labels: Record<string, string> = { all: 'All', te: 'Telugu', hi: 'Hindi', en: 'English', indian: 'All Indian' }
          return (
            <button key={lang} onClick={() => setSelectedLanguage(lang)} className="px-3 py-2 rounded-xl text-xs transition-all"
              style={{ background: selectedLanguage === lang ? 'var(--accent)' : 'var(--surface)', border: `1px solid ${selectedLanguage === lang ? 'var(--accent)' : 'var(--border)'}`, color: selectedLanguage === lang ? '#000' : 'var(--muted)', cursor: 'pointer' }}>
              {labels[lang]}
            </button>
          )
        })}
      </div>
      <input className="w-full px-4 py-3 text-sm mb-4" value={query} onChange={e => handleInput(e.target.value)} placeholder="Search title, actor, director..." />
      {error && <div className="p-3 mb-4 rounded-lg" style={{ background: '#330000', border: '1px solid #FF4444' }}><p className="text-xs text-red-400">Error: {error}</p></div>}
      {loading && <div className="text-center py-4"><div className="dot-loader"><span /><span /><span /></div></div>}
      {!loading && results.length === 0 && query.length >= 2 && !error && (
        <div className="text-center py-12 flex flex-col items-center gap-2">
          <div className="text-4xl">🔍</div>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>No movies found for &ldquo;{query}&rdquo;</p>
        </div>
      )}
      {!loading && query.length < 2 && (
        <div className="text-center py-12 flex flex-col items-center gap-2">
          <div className="text-4xl">🎬</div>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>Type to search millions of movies</p>
        </div>
      )}
      {results.map((m, i) => (
        <MovieCard key={i} movie={m} onAdd={onAdd} inWL={!!watchlist.find(w => w.title === m.title)} onClick={onOpenDetail} />
      ))}
    </div>
  )
}

// ─── WATCHLIST ────────────────────────────────────────────────────────────────
function Watchlist({ watchlist, onToggleWatched, onRemove, onRate, onReview }: {
  watchlist: any[]; onToggleWatched: (id: string, w: boolean) => void; onRemove: (id: string) => void
  onRate: (id: string, r: number) => void; onReview: (id: string, review: string) => void
}) {
  const [filter, setFilter] = useState<'all' | 'towatch' | 'watched'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'myrating' | 'az' | 'tmdb'>('newest')
  const watched = watchlist.filter(m => m.watched).length

  const filtered = filter === 'all' ? watchlist : filter === 'watched' ? watchlist.filter(m => m.watched) : watchlist.filter(m => !m.watched)
  const displayed = [...filtered].sort((a, b) => {
    if (sortBy === 'newest') return new Date(b.added_at).getTime() - new Date(a.added_at).getTime()
    if (sortBy === 'oldest') return new Date(a.added_at).getTime() - new Date(b.added_at).getTime()
    if (sortBy === 'myrating') return (b.user_rating || 0) - (a.user_rating || 0)
    if (sortBy === 'az') return a.title.localeCompare(b.title)
    if (sortBy === 'tmdb') return parseFloat(b.rating || '0') - parseFloat(a.rating || '0')
    return 0
  })

  return (
    <div className="p-4 overflow-y-auto min-h-0" style={{ flex: 1 }}>
      <h2 className="font-display text-xl mb-1" style={{ color: 'var(--text)' }}>My Watchlist</h2>
      <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>Your personal film collection</p>

      <div className="grid grid-cols-3 gap-2 mb-4">
        {[['Saved', watchlist.length], ['Watched', watched], ['To Watch', watchlist.length - watched]].map(([label, num]) => (
          <div key={label as string} className="rounded-xl p-3 text-center" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
            <div className="font-display text-2xl" style={{ color: 'var(--accent)' }}>{num}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{label}</div>
          </div>
        ))}
      </div>

      {watchlist.length > 0 && (
        <>
          <div className="flex gap-1 mb-3 p-1 rounded-xl" style={{ background: 'var(--surface)' }}>
            {([['all', 'All'], ['towatch', 'To Watch'], ['watched', 'Watched']] as const).map(([f, label]) => (
              <button key={f} onClick={() => setFilter(f)}
                className="flex-1 py-2 rounded-lg text-xs font-medium transition-all"
                style={{ background: filter === f ? 'var(--surface3)' : 'transparent', color: filter === f ? 'var(--text)' : 'var(--muted)', border: 'none', cursor: 'pointer' }}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs flex-shrink-0" style={{ color: 'var(--muted)' }}>Sort:</span>
            <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="flex-1 px-3 py-1.5 text-xs rounded-lg"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer' }}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="myrating">My rating</option>
              <option value="tmdb">TMDB rating</option>
              <option value="az">A – Z</option>
            </select>
          </div>
        </>
      )}

      {!watchlist.length && (
        <div className="text-center py-16 flex flex-col items-center gap-3">
          <div className="text-5xl">🎬</div>
          <p className="font-display text-lg" style={{ color: 'var(--text)' }}>Your watchlist is empty</p>
          <p className="text-sm max-w-xs" style={{ color: 'var(--muted)' }}>
            Head to Discover, tap any movie, and add it here. Your personal film collection awaits.
          </p>
        </div>
      )}
      {watchlist.length > 0 && displayed.length === 0 && (
        <div className="text-center py-10">
          <p className="text-sm" style={{ color: 'var(--muted)' }}>No {filter === 'watched' ? 'watched' : 'unwatched'} movies yet.</p>
        </div>
      )}
      {displayed.map(m => (
        <WatchlistItem key={m.id} m={m} onToggleWatched={onToggleWatched} onRemove={onRemove} onRate={onRate} onReview={onReview} />
      ))}
    </div>
  )
}

function WatchlistItem({ m, onToggleWatched, onRemove, onRate, onReview }: {
  m: any; onToggleWatched: (id: string, w: boolean) => void; onRemove: (id: string) => void
  onRate: (id: string, r: number) => void; onReview: (id: string, review: string) => void
}) {
  const [stars, setStars] = useState(m.user_rating || 0)
  const [showReview, setShowReview] = useState(false)
  const [review, setReview] = useState(m.user_review || '')
  const [savedReview, setSavedReview] = useState(m.user_review || '')

  return (
    <div className="rounded-2xl p-3 mb-3 card-enter" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex gap-3 mb-3">
        <div className="flex-shrink-0 relative rounded-xl overflow-hidden" style={{ width: 50, height: 75, background: 'var(--surface2)' }}>
          {m.poster_path
            ? <Image src={m.poster_path} alt={m.title} fill style={{ objectFit: 'cover' }} sizes="50px" />
            : <div className="w-full h-full flex items-center justify-center">🎬</div>}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium mb-1 leading-tight" style={{ color: 'var(--text)' }}>{m.title}</div>
          <div className="text-xs mb-2" style={{ color: 'var(--muted)' }}>{m.year} · {m.genre} · ★ {m.rating}</div>
          <div className="flex gap-2 flex-wrap">
            <button onClick={() => onToggleWatched(m.id, m.watched)} className="px-3 py-1.5 rounded-lg text-xs transition-all"
              style={{ background: m.watched ? '#051a0a' : 'transparent', border: '1px solid var(--border)', color: m.watched ? 'var(--green)' : 'var(--muted)', cursor: 'pointer' }}>
              {m.watched ? '✓ Watched' : 'Mark watched'}
            </button>
            <button onClick={() => setShowReview(!showReview)} className="px-3 py-1.5 rounded-lg text-xs"
              style={{ background: savedReview ? 'rgba(232,201,126,0.08)' : 'transparent', border: `1px solid ${savedReview ? 'rgba(232,201,126,0.3)' : 'var(--border)'}`, color: savedReview ? 'var(--accent)' : 'var(--muted)', cursor: 'pointer' }}>
              {savedReview ? '✎ Review' : '+ Review'}
            </button>
            <button onClick={() => onRemove(m.id)} className="px-3 py-1.5 rounded-lg text-xs"
              style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer' }}>
              Remove
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-0.5 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
        {[1, 2, 3, 4, 5].map(s => (
          <button key={s} type="button" onClick={() => { setStars(s); onRate(m.id, s) }}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg"
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: s <= stars ? 'var(--accent)' : 'var(--surface3)' }}>
            {s <= stars ? '★' : '☆'}
          </button>
        ))}
        <span className="text-xs ml-1" style={{ color: 'var(--muted)' }}>{stars ? `${stars}/5` : 'Rate'}</span>
      </div>

      {savedReview && !showReview && (
        <p className="text-xs mt-2 px-2 py-1.5 rounded-lg italic leading-relaxed" style={{ color: 'var(--muted)', background: 'var(--surface2)' }}>
          &ldquo;{savedReview}&rdquo;
        </p>
      )}
      {showReview && (
        <div className="mt-2">
          <textarea value={review} onChange={e => setReview(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl resize-none" rows={3}
            placeholder="Write your thoughts on this film..." />
          <div className="flex gap-2 mt-2">
            <button onClick={() => { onReview(m.id, review); setSavedReview(review); setShowReview(false) }}
              className="flex-1 py-2 rounded-xl text-xs font-medium"
              style={{ background: 'var(--accent)', color: '#000', border: 'none', cursor: 'pointer' }}>
              Save Review
            </button>
            <button onClick={() => { setReview(savedReview); setShowReview(false) }} className="px-4 py-2 rounded-xl text-xs"
              style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── FRIENDS ──────────────────────────────────────────────────────────────────
function Friends({ currentUser }: { currentUser: any }) {
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<any[]>([])
  const [following, setFollowing] = useState<Set<string>>(new Set())
  const [feed, setFeed] = useState<any[]>([])
  const debounce = useRef<any>(null)

  useEffect(() => { loadFollowing(); loadFeed() }, [])

  const loadFollowing = async () => {
    const { data } = await supabase.from('follows').select('following_id').eq('follower_id', currentUser.id)
    setFollowing(new Set((data || []).map((f: any) => f.following_id)))
  }

  const loadFeed = async () => {
    const { data: follows } = await supabase.from('follows').select('following_id').eq('follower_id', currentUser.id)
    if (!follows?.length) return
    const ids = follows.map((f: any) => f.following_id)
    const { data } = await supabase.from('watchlist').select('*,profiles(username)').in('user_id', ids).order('added_at', { ascending: false }).limit(20)
    setFeed(data || [])
  }

  const searchUsers = (q: string) => {
    setQuery(q); clearTimeout(debounce.current)
    if (q.length < 2) { setUsers([]); return }
    debounce.current = setTimeout(async () => {
      const { data } = await supabase.from('profiles').select('*').ilike('username', `%${q}%`).neq('id', currentUser.id).limit(5)
      setUsers(data || [])
    }, 400)
  }

  const toggleFollow = async (userId: string) => {
    if (following.has(userId)) {
      await supabase.from('follows').delete().eq('follower_id', currentUser.id).eq('following_id', userId)
      setFollowing(prev => { const s = new Set(prev); s.delete(userId); return s })
    } else {
      await supabase.from('follows').insert({ follower_id: currentUser.id, following_id: userId })
      setFollowing(prev => { const s = new Set(prev); s.add(userId); return s })
    }
    loadFeed()
  }

  return (
    <div className="p-4 overflow-y-auto min-h-0" style={{ flex: 1 }}>
      <h2 className="font-display text-xl mb-1" style={{ color: 'var(--text)' }}>Friends</h2>
      <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>Follow friends, see what they&apos;re watching</p>
      <p className="text-xs uppercase tracking-wider mb-2" style={{ color: 'var(--muted)' }}>Find people</p>
      <input className="w-full px-4 py-3 text-sm mb-3" value={query} onChange={e => searchUsers(e.target.value)} placeholder="Search by username..." />
      {users.map(u => (
        <div key={u.id} className="rounded-xl p-3 mb-2 flex items-center justify-between" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium"
              style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', color: '#000' }}>
              {u.username[0].toUpperCase()}
            </div>
            <div>
              <div className="text-sm" style={{ color: 'var(--text)' }}>@{u.username}</div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>Film enthusiast</div>
            </div>
          </div>
          <button onClick={() => toggleFollow(u.id)} className="px-4 py-2 rounded-xl text-xs font-medium transition-all"
            style={{ background: following.has(u.id) ? 'var(--surface2)' : 'var(--accent)', color: following.has(u.id) ? 'var(--muted)' : '#000', border: following.has(u.id) ? '1px solid var(--border)' : 'none', cursor: 'pointer' }}>
            {following.has(u.id) ? 'Following' : 'Follow'}
          </button>
        </div>
      ))}
      <p className="text-xs uppercase tracking-wider mb-2 mt-5" style={{ color: 'var(--muted)' }}>Friend activity</p>
      {!feed.length && (
        <div className="text-center py-12 flex flex-col items-center gap-3">
          <div className="text-5xl">👥</div>
          <p className="font-display text-lg" style={{ color: 'var(--text)' }}>No activity yet</p>
          <p className="text-sm max-w-xs" style={{ color: 'var(--muted)' }}>
            Search for friends above and follow them to see what they&apos;re saving and watching.
          </p>
        </div>
      )}
      {feed.map((a, i) => (
        <div key={i} className="rounded-xl p-3 mb-2 card-enter" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', color: '#000' }}>
              {(a.profiles?.username || '?')[0].toUpperCase()}
            </div>
            <div>
              <div className="text-sm" style={{ color: 'var(--text)' }}>@{a.profiles?.username || 'friend'} {a.watched ? 'watched' : 'saved'}</div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>{new Date(a.added_at).toLocaleDateString()}</div>
            </div>
          </div>
          <div className="flex gap-2 items-center">
            <div className="relative rounded-lg overflow-hidden flex-shrink-0" style={{ width: 40, height: 60, background: 'var(--surface2)' }}>
              {a.poster_path ? <Image src={a.poster_path} alt={a.title} fill style={{ objectFit: 'cover' }} sizes="40px" /> : <div className="w-full h-full flex items-center justify-center">🎬</div>}
            </div>
            <div>
              <div className="text-sm font-medium" style={{ color: 'var(--text)' }}>{a.title}</div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>{a.year} · {a.genre}</div>
              {a.user_rating && <div className="text-xs" style={{ color: 'var(--accent)' }}>{'★'.repeat(a.user_rating)}</div>}
              {a.user_review && <p className="text-xs italic mt-0.5 line-clamp-1" style={{ color: 'var(--muted)' }}>&ldquo;{a.user_review}&rdquo;</p>}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── CHAT ─────────────────────────────────────────────────────────────────────
function Chat() {
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: "Hey! I'm your AI movie expert. Ask me anything — what to watch tonight, plot explanations, hidden gems, director filmographies. I'm all yours!" }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const send = async () => {
    const msg = input.trim()
    if (!msg || loading) return
    const newMsgs = [...msgs, { role: 'user', content: msg }]
    setMsgs(newMsgs); setInput(''); setLoading(true)
    try {
      const data = await callClaude('', 600, 'You are CineAI, an expert movie companion. Answer concisely, friendly, no markdown formatting.', newMsgs.map(m => ({ role: m.role, content: m.content })))
      setMsgs([...newMsgs, { role: 'assistant', content: data.content?.[0]?.text || 'Something went wrong, try again!' }])
    } catch { setMsgs([...newMsgs, { role: 'assistant', content: 'Something went wrong, try again!' }]) }
    setLoading(false)
  }

  return (
    <div className="p-4 flex flex-col flex-1 min-h-0">
      <h2 className="font-display text-xl mb-1" style={{ color: 'var(--text)' }}>AI Chat</h2>
      <p className="text-xs mb-3" style={{ color: 'var(--muted)' }}>Your personal film expert</p>
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 rounded-2xl p-4 mb-3 overscroll-contain" style={{ background: 'var(--surface)' }}>
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[min(20rem,85vw)] sm:max-w-md px-3 py-2 rounded-2xl text-sm leading-relaxed ${m.role === 'user' ? 'self-end' : 'self-start'}`}
            style={{ background: m.role === 'user' ? 'var(--accent)' : 'var(--surface2)', color: m.role === 'user' ? '#000' : 'var(--text)', borderBottomRightRadius: m.role === 'user' ? 4 : undefined, borderBottomLeftRadius: m.role === 'assistant' ? 4 : undefined }}>
            {m.content}
          </div>
        ))}
        {loading && <div className="self-start px-3 py-2 rounded-2xl" style={{ background: 'var(--surface2)' }}><div className="dot-loader"><span /><span /><span /></div></div>}
        <div ref={bottom} />
      </div>
      <div className="flex gap-2">
        <input className="flex-1 min-w-0 px-4 py-3 text-sm" value={input} onChange={e => setInput(e.target.value)}
          placeholder="Ask anything about movies..." onKeyDown={e => e.key === 'Enter' && send()} enterKeyHint="send" />
        <button type="button" onClick={send} disabled={loading}
          className="px-4 sm:px-5 py-3 rounded-xl text-sm font-medium flex-shrink-0 min-h-[48px] sm:min-h-0"
          style={{ background: 'var(--accent)', color: '#000', border: 'none', cursor: 'pointer', opacity: loading ? 0.6 : 1 }}>Send</button>
      </div>
    </div>
  )
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [tab, setTab] = useState('discover')
  const [watchlist, setWatchlist] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [detailMovie, setDetailMovie] = useState<any>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null)
  const toastTimer = useRef<any>(null)

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type })
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2500)
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        setUser(session.user)
        const { data: p } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
        setProfile(p)
        loadWatchlist(session.user.id)
      } else if (process.env.NODE_ENV === 'development') {
        setUser({ id: 'dev', email: 'dev@local' })
        setProfile({ username: 'dev' })
        setWatchlist([])
      }
      setLoading(false)
    })
  }, [])

  const loadWatchlist = async (uid: string) => {
    const { data } = await supabase.from('watchlist').select('*').eq('user_id', uid).order('added_at', { ascending: false })
    setWatchlist(data || [])
  }

  const addToWatchlist = async (movie: any) => {
    if (!user) return
    if (watchlist.find(w => w.title === movie.title)) { showToast('Already in your watchlist', 'info'); return }
    const item = { user_id: user.id, movie_id: movie.tmdb_id || 0, title: movie.title, poster_path: movie.poster || '', year: movie.year, genre: movie.genre, rating: String(movie.tmdb_rating || movie.rating), watched: false }
    const { data } = await supabase.from('watchlist').insert(item).select()
    if (data) { setWatchlist(prev => [data[0], ...prev]); showToast(`Added "${movie.title}"`) }
  }

  const toggleWatched = async (id: string, current: boolean) => {
    await supabase.from('watchlist').update({ watched: !current }).eq('id', id)
    setWatchlist(prev => prev.map(m => m.id === id ? { ...m, watched: !current } : m))
    showToast(current ? 'Marked as unwatched' : 'Marked as watched ✓')
  }

  const removeFromWL = async (id: string) => {
    await supabase.from('watchlist').delete().eq('id', id)
    setWatchlist(prev => prev.filter(m => m.id !== id))
    showToast('Removed from watchlist', 'info')
  }

  const rateWatchlistItem = async (id: string, rating: number) => {
    await supabase.from('watchlist').update({ user_rating: rating }).eq('id', id)
    setWatchlist(prev => prev.map(m => m.id === id ? { ...m, user_rating: rating } : m))
  }

  const reviewWatchlistItem = async (id: string, review: string) => {
    await supabase.from('watchlist').update({ user_review: review }).eq('id', id)
    setWatchlist(prev => prev.map(m => m.id === id ? { ...m, user_review: review } : m))
    showToast('Review saved')
  }

  const handleAuth = (u: any, p: any) => { setUser(u); setProfile(p); loadWatchlist(u.id) }
  const handleLogout = async () => { await supabase.auth.signOut(); setUser(null); setProfile(null); setWatchlist([]) }

  if (loading) return (
    <div className="min-h-[100dvh] flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="text-center">
        <div className="font-display text-4xl mb-3" style={{ color: 'var(--accent)' }}>CineAI</div>
        <div className="dot-loader justify-center"><span /><span /><span /></div>
      </div>
    </div>
  )

  if (!user) return <AuthScreen onAuth={handleAuth} />

  return (
    <div className="w-full min-h-[100dvh] flex flex-col pb-[env(safe-area-inset-bottom)]"
      style={{ background: 'var(--bg)' }}>

      <div className="flex items-center justify-between px-4 pb-2 flex-shrink-0 gap-2"
        style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <span className="font-display text-xl" style={{ color: 'var(--accent)' }}>CineAI</span>
        <button type="button" onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-2 sm:py-1.5 rounded-full text-xs min-h-[44px] sm:min-h-0 max-w-[min(100%,12rem)] transition-opacity hover:opacity-75"
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer' }}>
          <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', color: '#000' }}>
            {profile?.username?.[0]?.toUpperCase() || '?'}
          </div>
          <span className="truncate">{profile?.username}</span>
        </button>
      </div>

      <div className="flex gap-1 px-2 sm:px-4 pb-2 flex-shrink-0 overflow-x-auto no-scrollbar">
        {TABS.map(t => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className="flex-1 min-w-[4.5rem] sm:min-w-0 py-2.5 sm:py-2 rounded-xl text-[10px] sm:text-xs transition-all touch-manipulation"
            style={{ background: tab === t.id ? 'var(--surface2)' : 'transparent', border: `1px solid ${tab === t.id ? 'var(--border)' : 'transparent'}`, color: tab === t.id ? 'var(--text)' : 'var(--muted)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col min-h-0 flex-1" style={{ overflow: 'hidden' }}>
        {tab === 'discover'  && <Discover watchlist={watchlist} onAdd={addToWatchlist} onOpenDetail={setDetailMovie} />}
        {tab === 'search'    && <Search watchlist={watchlist} onAdd={addToWatchlist} onOpenDetail={setDetailMovie} />}
        {tab === 'watchlist' && <Watchlist watchlist={watchlist} onToggleWatched={toggleWatched} onRemove={removeFromWL} onRate={rateWatchlistItem} onReview={reviewWatchlistItem} />}
        {tab === 'friends'   && <Friends currentUser={user} />}
        {tab === 'chat'      && <Chat />}
      </div>

      {detailMovie && (
        <MovieModal movie={detailMovie} onClose={() => setDetailMovie(null)} onAdd={addToWatchlist}
          inWatchlist={(title) => !!watchlist.find(w => w.title === title)} />
      )}

      {toast && <Toast message={toast.msg} type={toast.type} />}
    </div>
  )
}
