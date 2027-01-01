import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

// supabase-js appends /auth/v1 and /rest/v1 itself, so only the project origin may be passed in.
// A value like https://<ref>.supabase.co/rest/v1/ otherwise produces "Invalid path specified in request URL".
function toProjectOrigin(value) {
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
}

const url = toProjectOrigin(rawUrl);

if (rawUrl && url && rawUrl.replace(/\/+$/, '') !== url) {
  console.warn(`VITE_SUPABASE_URL should be just the project URL (${url}). Ignoring extra path "${rawUrl.slice(url.length)}".`);
}

export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes('YOUR_PROJECT_REF') && !anonKey.includes('YOUR_SUPABASE'));
export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null;
