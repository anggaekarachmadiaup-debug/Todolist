import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  column: string;
  created_at: number;
  position: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _client: SupabaseClient<any> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getSupabaseClient(): SupabaseClient<any> | null {
  if (_client) return _client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error(
      '[Supabase] VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY tidak ditemukan. Sync dinonaktifkan.'
    );
    return null;
  }
  _client = createClient(url, key);
  return _client;
}
