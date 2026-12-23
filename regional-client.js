import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { APP_CONFIG } from './config.js';
// Separate browser storage prevents regional login/logout replacing the main session.
export const regional = createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey, {
  auth: { storageKey: 'hala-talab-bartella-regional-v1', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
});
