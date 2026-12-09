// Where the desktop app (Mac, Windows, Steam Deck) sends diagnostics: a small database of the developer's own
// (Supabase project "debt-to-the-moon", table `diagnostics`). The key below is the project's *publishable* key, which is
// meant to ship in apps: the table's row-level security lets it INSERT and nothing else, so anyone holding it can add rows
// but never read anyone's. Reading needs the developer's own login (see docs/diagnostics.md).
import { fitRecord, type DiagRecord } from './diag';

const URL_BASE = 'https://nkcsamdyftkpkyatovbr.supabase.co/rest/v1/diagnostics';
const KEY = 'sb_publishable_Hy2wo8PRM2sxrmrFCmHtKg_0R4pUfYi';

/** The table row for a record (exported for tests). */
export function toRow(rec: DiagRecord) {
  return { kind: rec.kind, fp: rec.fp, version: rec.version, app: String(rec.env?.app ?? ''), session: rec.session, n: rec.n, at_ms: rec.at, rec };
}

/** True = the record is taken care of (sent, or can never be sent); false = try again later. */
export async function sendRemote(rec: DiagRecord): Promise<boolean> {
  const post = (r: DiagRecord) => fetch(URL_BASE, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(toRow(r)),
  });
  try {
    let res = await post(rec);
    // The table refuses a record over 24,000 bytes as stored (a CHECK: Postgres code 23514). Records are made well under
    // that (fitRecord), but numbers take more room stored than written: if one is still refused, send only what
    // identifies the problem (fitRecord with no room left) rather than lose it.
    if (res.status === 400 && (await res.json().catch(() => null))?.code === '23514') res = await post(fitRecord(rec, 0));
    // A refusal that retrying can't fix (too big, malformed, or a duplicate from a retry: 409) must not block the records behind it.
    // (No ON CONFLICT: that would need read access, which the public key must never have.)
    return res.ok || (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429);
  } catch {
    return false; // offline
  }
}
