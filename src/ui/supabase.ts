// The developer's own small database (Supabase project "debt-to-the-moon"), reached by the desktop app for diagnostics
// (diag-remote.ts) and the Daily Moon leaderboard (leaderboard.ts). The key is the project's *publishable* key, which is
// meant to ship in apps: row-level security lets it add diagnostics and call the leaderboard's functions, and nothing
// else. The hosted claude.ai page cannot reach it (its content policy blocks other hosts); it has its own store.
export const SUPABASE_URL = 'https://nkcsamdyftkpkyatovbr.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Hy2wo8PRM2sxrmrFCmHtKg_0R4pUfYi';

/** Call one of the database's functions (`public.<name>`). Throws on a network failure or a refusal. */
export async function rpc<T>(name: string, args: Record<string, unknown>, timeoutMs = 8000): Promise<T> {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: ctl?.signal,
    });
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
