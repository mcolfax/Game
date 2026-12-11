// Seed sharing on screen: what a typed seed or share code will play (the hint under the New Run seed box), and copying a
// run's code. The code itself is game/share.ts.
import { decodeShare, fitShare, isUpcomingDailySeed, type ShareFit } from '../game/share';
import { lockedContent, isUnlocked } from '../game/unlocks';
import { CHALLENGE_UNLOCK_NIGHT, CHALLENGE_BY_ID } from '../game/challenges';
import { SATCHEL_BY_ID } from '../game/satchels';
import { dailyKey } from '../game/daily';
import type { Profile } from '../game/profile';
import { esc } from './components';

/** A share code fitted to this player's unlocks, or null when the text is a plain seed. */
export function shareFor(p: Profile, text: string): ShareFit | null {
  const share = decodeShare(text);
  if (!share) return null;
  return fitShare(share, {
    locked: lockedContent(p),
    satchelOpen: (id) => isUnlocked(p, 'satchel', id),
    maxDebt: p.maxDebt,
    challengesOpen: p.furthestNight >= CHALLENGE_UNLOCK_NIGHT,
  });
}

/** One line under the seed box saying what the typed text will play. HTML (empty for nothing typed). */
export function seedHintHtml(p: Profile, text: string): string {
  const t = text.trim();
  if (!t || t.startsWith('@')) return '';
  if (isUpcomingDailySeed(t, dailyKey())) return '<span class="warn">That is a Daily Moon seed. Play it from Daily Moon on the main menu.</span>';
  const fit = shareFor(p, t);
  if (!fit) return 'A bare seed plays with the Satchel and Debt picked above. Paste a full share code to play a friend\'s exact run.';
  const s = fit.share;
  const what = [SATCHEL_BY_ID[s.satchelId]?.name, `Debt ${s.debt}`, s.challenge ? `${CHALLENGE_BY_ID[s.challenge]?.name} challenge` : ''].filter(Boolean).join(' · ');
  if (!fit.setupOk) return `<span class="warn">Shared run: ${esc(what)}. It needs ${esc(fit.missing.join(' and '))}, which you have not unlocked yet, so seed <b>${esc(s.seed)}</b> plays with your own picks and will not match.</span>`;
  if (fit.extraLocked) return `<span class="ok">Shared run: ${esc(what)}.</span> The sharer had ${fit.extraLocked} Spirit Tile${fit.extraLocked === 1 ? '' : 's'} or trinket${fit.extraLocked === 1 ? '' : 's'} you have not unlocked yet, so the market may differ.`;
  return `<span class="ok">Shared run: ${esc(what)}. You will play exactly the same run.</span>`;
}

/** Copy text to the clipboard. Must be called from a click. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* refused (embedded frame, no permission): try the old way */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
