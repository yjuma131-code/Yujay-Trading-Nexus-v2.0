import { createClient } from '@supabase/supabase-js'

// The URL and publishable key are public client configuration.
// Row Level Security protects every user's private database rows.
const supabaseUrl = 'https://xcnidscyznnajbzuasye.supabase.co'
const supabasePublishableKey = 'sb_publishable_-q5l1v-w-hS83yKO4tBIrg_5D0mFZdH'

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})
