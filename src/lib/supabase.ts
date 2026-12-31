import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://lhrqycggpmxaigauxbkp.supabase.co'
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'familia-os-auth',
  },
})
