import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { APP_CONFIG } from './config.js';

export function isSupabaseConfigured() {
  return Boolean(
    APP_CONFIG.supabaseUrl &&
    APP_CONFIG.supabaseAnonKey &&
    !APP_CONFIG.supabaseUrl.includes('YOUR-PROJECT') &&
    !APP_CONFIG.supabaseAnonKey.includes('YOUR_PUBLIC_ANON_KEY')
  );
}

export const supabase = isSupabaseConfigured()
  ? createClient(APP_CONFIG.supabaseUrl, APP_CONFIG.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// Always verify admin privileges on the server. User-editable metadata must
// never grant access to the admin dashboard.
export async function checkAdminAccess(user, expectedAccessToken = null) {
  if (!supabase || !user?.id) return 'denied';
  try {
    const before = await supabase.auth.getSession();
    const session = before.data?.session;
    if (before.error || !session?.access_token || session.user?.id !== user.id ||
        (expectedAccessToken !== null && session.access_token !== expectedAccessToken)) return 'retry';
    const { data, error } = await supabase.rpc('hala_is_admin');
    if (error) return 'retry';
    const after = await supabase.auth.getSession();
    if (after.error || after.data?.session?.user?.id !== user.id ||
        after.data?.session?.access_token !== session.access_token) return 'retry';
    if (data === true) return 'allowed';
    if (data === false) return 'denied';
    return 'retry';
  } catch (_) {
    return 'retry';
  }
}

export async function verifyAdmin(user) {
  return (await checkAdminAccess(user)) === 'allowed';
}
