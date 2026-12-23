// Illustrated art, when it exists. Drop an image at src/assets/art/<kind>/<id>.(webp|png|jpg)
// (e.g. art/trinket/abacus.webp, art/spirit/lantern_boy.webp, art/pack/fortune.webp) and the
// game shows it in place of that item's symbol. Items without art keep their symbol.
const files = import.meta.glob('../assets/art/*/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const ART: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const m = /art\/([^/]+)\/([^/.]+)\.\w+$/.exec(path);
  if (m) ART[`${m[1]}:${m[2]}`] = url;
}

export type ArtKind = 'trinket' | 'spirit' | 'charter' | 'pack' | 'fortune' | 'collector' | 'moon' | 'merchant' | 'tag' | 'star' | 'satchel' | 'satchel-fine' | 'challenge' | 'achievement' | 'logo' | 'scale' | 'glim' | 'coin' | 'backdrop';

export function artUrl(kind: ArtKind, id: string): string | null {
  return ART[`${kind}:${id}`] ?? null;
}

/** An <img> for the item's art, or '' when there is none (callers fall back to the symbol). */
export function artImg(kind: ArtKind, id: string): string {
  const u = artUrl(kind, id);
  return u ? `<img class="art-img" src="${u}" alt="" draggable="false">` : '';
}

/** A Collector's portrait, or its symbol when it has no art yet. `size` picks the CSS size class. */
export function collectorPic(id: string, glyphHtml: string, size: 'sm' | 'md' | 'lg' = 'md'): string {
  const u = artUrl('collector', id);
  return u ? `<img class="art-img collector-art ca-${size}" src="${u}" alt="" draggable="false">` : glyphHtml;
}

/** The item's art sized like the text symbol it replaces (1.4em, inline), or the fallback symbol when there is none. */
export function artIcon(kind: ArtKind, id: string, fallback: string): string {
  const u = artUrl(kind, id);
  return u ? `<img class="art-icon" src="${u}" alt="" draggable="false">` : fallback;
}

/** Every illustration's URL, for the loading screen to warm up. */
export function allArtUrls(): string[] {
  return Object.values(ART);
}
