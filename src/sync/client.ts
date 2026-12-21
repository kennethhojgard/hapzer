import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase-forbindelse. URL og den offentlige nøgle (publishable/anon) må gerne ligge i koden:
 * adgangen styres af Row Level Security i databasen (se supabase/schema.sql).
 * De kan også sættes med VITE_SUPABASE_URL og VITE_SUPABASE_KEY ved build.
 */
const FALLBACK_URL = 'https://ammapgfxjwnxuseejvef.supabase.co'
const FALLBACK_KEY = 'sb_publishable_4Zc4djhyGSDJQFHDrjDMQw_nBhxQgL5'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || FALLBACK_URL
const key = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) || FALLBACK_KEY

export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
export const syncConfigured = supabase !== null
