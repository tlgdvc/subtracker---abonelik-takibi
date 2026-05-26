/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'https://your-project-id.supabase.co' &&
  supabaseAnonKey !== 'your-anon-key'
);

if (!isSupabaseConfigured) {
  console.info(
    '%c⚡ Subly Demo Mode %c Supabase yapılandırılmamış. Veriler localStorage\'da saklanıyor.',
    'background: #4f46e5; color: white; padding: 2px 8px; border-radius: 4px; font-weight: bold;',
    'color: #94a3b8;'
  );
}

// Create client with safe fallback values
export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
);
