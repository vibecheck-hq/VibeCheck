const FALLBACK_SUPABASE_URL = 'https://qnnnnvlissdqdwmkgrao.supabase.co';

function cleanSupabaseUrl(raw: string | undefined): string {
  if (!raw) return FALLBACK_SUPABASE_URL;
  const trimmed = raw.trim();
  const mdMatch = trimmed.match(/\((https:\/\/[^)\s]+)\)/);
  const candidate = (mdMatch ? mdMatch[1] : trimmed).replace(/\/+$/, '');
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(candidate)
    ? candidate
    : FALLBACK_SUPABASE_URL;
}

export const SUPABASE_URL: string = cleanSupabaseUrl(
  import.meta.env.VITE_SUPABASE_URL
);
