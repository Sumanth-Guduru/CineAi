'use client'
import Image from 'next/image'
import { useState } from 'react'
import { IMG_BASE } from '@/lib/tmdb'

const STREAM_STYLES: Record<string, string> = {
  'Netflix': 'bg-red-950 text-red-400',
  'Prime': 'bg-blue-950 text-blue-400',
  'HBO Max': 'bg-purple-950 text-purple-400',
  'Disney+': 'bg-blue-950 text-blue-300',
  'Hulu': 'bg-green-950 text-green-400',
  'Apple TV+': 'bg-gray-900 text-gray-400',
}

export default function MovieCard({ movie, onAddToWatchlist, inWatchlist }: {
  movie: any
  onAddToWatchlist: (movie: any) => void
  inWatchlist?: boolean
}) {
  const [stars, setStars] = useState(0)
  const [added, setAdded] = useState(inWatchlist || false)

  const handleAdd = () => {
    onAddToWatchlist(movie)
    setAdded(true)
  }

  return (
    <div className="card-enter rounded-2xl overflow-hidden mb-3" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex">
        {/* Poster */}
        <div className="w-24 flex-shrink-0 bg-gray-900 relative" style={{ minHeight: 144 }}>
          {movie.poster ? (
            <Image src={movie.poster} alt={movie.title} fill style={{ objectFit: 'cover' }} sizes="96px" />
          ) : (
            <div className="w-full h-36 flex items-center justify-center text-3xl">🎬</div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 p-3 min-w-0">
          <div className="font-display text-base leading-tight mb-1" style={{ color: 'var(--text)' }}>{movie.title}</div>
          <div className="text-xs mb-2" style={{ color: 'var(--muted)' }}>{movie.year}</div>
          <div className="flex flex-wrap gap-1 mb-2">
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: '#1a1500', color: 'var(--accent)' }}>
              ★ {movie.tmdb_rating || movie.rating}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--surface3)', color: 'var(--muted)' }}>
              {movie.genre}
            </span>
            {(movie.streaming || []).map((s: string) => (
              <span key={s} className={`text-xs px-2 py-0.5 rounded-full ${STREAM_STYLES[s] || 'bg-gray-900 text-gray-400'}`}>{s}</span>
            ))}
          </div>
          <p className="text-xs leading-relaxed line-clamp-3 mb-1" style={{ color: 'var(--muted)' }}>
            {movie.overview || movie.description}
          </p>
          {movie.why && (
            <p className="text-xs italic" style={{ color: 'var(--accent2)' }}>{movie.why}</p>
          )}
        </div>
      </div>

      {/* Stars */}
      <div className="flex items-center gap-1 px-3 py-2" style={{ borderTop: '1px solid var(--border)' }}>
        {[1,2,3,4,5].map(s => (
          <button key={s} onClick={() => setStars(s)} className="text-base transition-colors" style={{ color: s <= stars ? 'var(--accent)' : 'var(--surface3)', background: 'none', border: 'none', cursor: 'pointer' }}>
            {s <= stars ? '★' : '☆'}
          </button>
        ))}
        <span className="text-xs ml-1" style={{ color: 'var(--muted)' }}>{stars ? `${stars}/5` : 'Rate it'}</span>
      </div>

      {/* Actions */}
      <div className="flex gap-2 px-3 pb-3">
        <button
          onClick={handleAdd}
          className="flex-1 py-1.5 rounded-lg text-xs transition-all"
          style={{
            background: added ? 'var(--surface2)' : 'transparent',
            border: `1px solid ${added ? 'var(--accent)' : 'var(--border)'}`,
            color: added ? 'var(--accent)' : 'var(--muted)',
            cursor: 'pointer'
          }}
        >
          {added ? '✓ In Watchlist' : '+ Watchlist'}
        </button>
        <button
          className="flex-1 py-1.5 rounded-lg text-xs transition-all"
          style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer' }}
          onClick={() => window.dispatchEvent(new CustomEvent('findSimilar', { detail: movie }))}
        >
          Similar ↗
        </button>
      </div>
    </div>
  )
}
