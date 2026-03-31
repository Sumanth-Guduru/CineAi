import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

export type Profile = {
  id: string
  username: string
  avatar_url?: string
  created_at: string
}

export type WatchlistItem = {
  id: string
  user_id: string
  movie_id: number
  title: string
  poster_path: string
  year: string
  genre: string
  rating: string
  watched: boolean
  user_rating?: number
  user_review?: string
  added_at: string
}
