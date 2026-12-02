import type { Suit } from '../game/types';

// Hand-drawn-feeling suit glyphs as inline SVG (no image assets needed).
export function suitSvg(suit: Suit, size = 40): string {
  const s = `width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"`;
  switch (suit) {
    case 'coin':
      return `<svg ${s}><path fill="currentColor" fill-rule="evenodd" d="M20 5a15 15 0 1 1 0 30a15 15 0 1 1 0-30zM15 15h10v10h-10z"/><circle cx="20" cy="20" r="12.2" fill="none" stroke="var(--tile)" stroke-width="1.2" opacity=".55"/></svg>`;
    case 'moon':
      return `<svg ${s}><path fill="currentColor" d="M27 5.5A15 15 0 1 0 27 34.5A12 12 0 1 1 27 5.5Z"/><circle cx="30" cy="11" r="1.6" fill="currentColor"/><circle cx="33" cy="17" r="1" fill="currentColor"/></svg>`;
    case 'knot':
      return `<svg ${s}><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M20 20C14 12 14 5 20 5s6 7 0 15z"/><path d="M20 20c6 8 6 15 0 15s-6-7 0-15z"/><path d="M20 20c-8 6-15 6-15 0s7-6 15 0z"/><path d="M20 20c8-6 15-6 15 0s-7 6-15 0z"/></g></svg>`;
    case 'omen':
      return `<svg ${s}><path fill="none" stroke="currentColor" stroke-width="2.6" d="M4 20Q20 5 36 20Q20 35 4 20Z"/><circle cx="20" cy="20" r="6" fill="currentColor"/><circle cx="22" cy="18" r="1.8" fill="var(--omen-bg)"/><path stroke="currentColor" stroke-width="2" d="M20 3v4M20 33v4M8 8l3 3M32 8l-3 3"/></svg>`;
  }
}

export function moonArt(): string {
  return `<svg class="moon-art" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="mg" cx="40%" cy="38%" r="65%"><stop offset="0" stop-color="#fff6dc"/><stop offset=".7" stop-color="#f0d79a"/><stop offset="1" stop-color="#c79a4a"/></radialGradient>
    </defs>
    <circle cx="100" cy="100" r="78" fill="url(#mg)"/>
    <circle cx="74" cy="80" r="11" fill="#d9b46a" opacity=".55"/>
    <circle cx="128" cy="118" r="16" fill="#d9b46a" opacity=".45"/>
    <circle cx="112" cy="66" r="6" fill="#d9b46a" opacity=".5"/>
    <circle cx="84" cy="132" r="7" fill="#d9b46a" opacity=".5"/>
    <path d="M62 104q10 8 20 0M118 104q10 8 20 0" stroke="#7a5626" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M90 140q10 -6 20 0" stroke="#7a5626" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}
