// What every printed card shares: the Tally card (tally-card.ts) and the run's print (run-print.ts). Drawing helpers
// for an ivory slip on a night sky, and the window that shows a card and offers Save, Copy and Share. Saving works on
// the web, on phones, in the desktop app and on the claude.ai page.
import { padAfterRender } from './gamepad';
import { inApp, saveInApp } from './native';

export const INK = '#1a1530', PAPER = '#f3ead6';

export const loadImg = (src: string) => new Promise<HTMLImageElement | null>((res) => {
  const im = new Image();
  im.onload = () => res(im);
  im.onerror = () => res(null);
  im.src = src;
});

/** Shrink a font until the text fits. */
export function fitFont(g: CanvasRenderingContext2D, text: string, weight: number, size: number, family: string, max: number, step = 4): void {
  let s = size;
  do { g.font = `${weight} ${s}px ${family}`; s -= step; } while (g.measureText(text).width > max && s > 12);
}

/** The night behind a slip. */
export function nightSky(g: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#17142c'); sky.addColorStop(1, '#0e0c1d');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#efe6d2';
  for (let i = 0; i < 70; i++) { const x = (i * 397) % w, y = (i * 211) % h; g.globalAlpha = 0.15 + (i % 5) * 0.08; g.fillRect(x, y, i % 7 ? 3 : 5, i % 7 ? 3 : 5); }
  g.globalAlpha = 1;
}

/** A slip's outline: straight sides, a torn zigzag top and bottom that reaches 0.7 * z past T and B. */
export function slipPath(g: CanvasRenderingContext2D, L: number, T: number, R: number, B: number, z: number): void {
  g.beginPath(); g.moveTo(L, T);
  for (let x = L; x < R; x += z * 2) { g.lineTo(x + z, T - z * 0.7); g.lineTo(Math.min(R, x + z * 2), T); }
  g.lineTo(R, B);
  for (let x = R; x > L; x -= z * 2) { g.lineTo(x - z, B + z * 0.7); g.lineTo(Math.max(L, x - z * 2), B); }
  g.closePath();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
interface Downloads { save(req: { filename: string; data: Blob | string }): Promise<{ status: 'saved' | 'delivered' }> }
/** On the claude.ai page a plain download link does nothing: files go through the page's `downloads` capability.
 *  Resolves null everywhere else (desktop, local dev) and when that page cannot save files. */
function artifactDownloads(): Promise<Downloads | null> {
  const claude = (window as any).claude;
  if (!claude?.use) return Promise.resolve(null);
  return Promise.resolve(claude.use('downloads')).catch(() => null);
}
/* eslint-enable @typescript-eslint/no-explicit-any */
const SAVE_ERRORS: Record<string, string> = {
  declined: 'Not saved.',
  rate_limited: 'A save is already waiting. Try again in a moment.',
  host_unavailable: 'This app cannot save files. Open the game in a browser to save it.',
};

const blobOf = (c: HTMLCanvasElement) => new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
let open = false;

export interface ShareCard {
  /** Draws the finished picture: the one that is saved, copied and shared. */
  draw: () => Promise<HTMLCanvasElement>;
  fileName: string;
  /** The window's name for a screen reader. */
  label: string;
  /** What shows above the buttons. `url` is the finished picture. */
  body: (url: string) => string;
  /** An extra class on the window. */
  cls?: string;
  onClose?: () => void;
}

/** Show a card with its Save, Copy, Share and Close buttons. Null when a card is already up. */
export async function openShareCard(o: ShareCard): Promise<HTMLElement | null> {
  if (open) return null;
  open = true;
  let canvas: HTMLCanvasElement, url: string, blob: Blob | null;
  try {
    canvas = await o.draw();
    url = canvas.toDataURL('image/png');
    blob = await blobOf(canvas);
  } catch (err) { open = false; throw err; }
  const file = blob ? new File([blob], o.fileName, { type: 'image/png' }) : null;
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });
  const inArtifact = !!(window as unknown as { claude?: { use?: unknown } }).claude?.use;
  const downloads = artifactDownloads();
  const root = document.createElement('div');
  root.className = `tcard-fx ${o.cls ?? ''}`.trim();
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', o.label);
  root.innerHTML = `<div class="tcard-box">
      ${o.body(url)}
      <div class="tcard-actions">
        ${inArtifact && !blob ? '' : '<button class="btn primary" data-tc="save">Save image</button>'}
        ${typeof ClipboardItem !== 'undefined' && 'write' in (navigator.clipboard ?? {}) ? '<button class="btn" data-tc="copy">Copy</button>' : ''}
        ${canShare ? '<button class="btn" data-tc="share">Share</button>' : ''}
        <button class="btn" data-tc="close">Close</button>
      </div>
      <p class="tcard-note" aria-live="polite"></p>
    </div>`;
  const from = document.activeElement as HTMLElement | null;
  document.body.appendChild(root);
  const note = root.querySelector<HTMLElement>('.tcard-note')!;
  const buttons = [...root.querySelectorAll<HTMLElement>('[data-tc]')];
  const close = () => {
    root.remove(); open = false; removeEventListener('keydown', key, true);
    if (from?.isConnected) from.focus({ preventScroll: true });
    padAfterRender();
    o.onClose?.();
  };
  // The card holds the keyboard while it is up: no shortcut reaches the game behind it, and Tab stays on its buttons.
  const key = (e: KeyboardEvent) => {
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      e.preventDefault();
      const at = buttons.indexOf(document.activeElement as HTMLElement);
      buttons[at < 0 ? (e.shiftKey ? buttons.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    }
  };
  addEventListener('keydown', key, true);
  buttons[0].focus({ preventScroll: true });
  padAfterRender();
  let saving = false;
  root.addEventListener('click', async (e) => {
    const act = (e.target as Element).closest<HTMLElement>('[data-tc]')?.dataset.tc;
    if (!act && e.target === root) return close();
    if (act === 'close') close();
    if (act === 'save' && inArtifact) {
      const dl = await downloads;
      if (!dl || !blob) { note.textContent = 'Saving is not available here. Try Copy or Share.'; return; }
      try {
        const { status } = await dl.save({ filename: o.fileName, data: blob });
        note.textContent = status === 'saved' ? 'Saved.' : '';
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        note.textContent = SAVE_ERRORS[code] ?? 'Could not save here. Try Copy or Share.';
      }
    } else if (act === 'save' && inApp) {
      if (saving) return; // the save window is up
      if (!blob) { note.textContent = 'Could not make the picture. Close this and try again.'; return; }
      saving = true; note.textContent = '';
      note.textContent = await saveInApp(blob, o.fileName);
      saving = false;
    } else if (act === 'save') {
      const a = document.createElement('a');
      a.href = url; a.download = o.fileName; document.body.appendChild(a); a.click(); a.remove();
      note.textContent = 'Saved to your downloads.';
    }
    if (act === 'copy') {
      try {
        if (!blob) throw new Error('no picture');
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); note.textContent = 'Copied. Paste it anywhere.';
      } catch { note.textContent = 'Could not copy here. Try Save image.'; }
    }
    if (act === 'share' && file) {
      try { await navigator.share({ files: [file], title: 'Debt to the Moon' }); }
      catch (err) { if ((err as { name?: string })?.name !== 'AbortError') note.textContent = 'Could not share here. Try Save image or Copy.'; } // AbortError: cancelled
    }
  });
  return root;
}
