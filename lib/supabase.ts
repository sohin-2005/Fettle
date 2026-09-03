import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Lazily-created singleton Supabase client.
 *
 * Returns `null` when the env vars are absent, which is a supported state:
 * the whole app is local-first and every cloud call is guarded by a null
 * check, so Fettle runs fully offline with no Supabase project at all.
 */
let client: SupabaseClient | null = null;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: {
        persistSession: true,
        // needed so the magic-link / confirmation redirect can be consumed
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export function supabaseConfigured(): boolean {
  return Boolean(url && key);
}
