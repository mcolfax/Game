// Illustrated art, when it exists. Drop an image at src/assets/art/<kind>/<id>.(webp|png|jpg)
// (e.g. art/trinket/abacus.webp, art/spirit/lantern_boy.webp, art/pack/fortune.webp) and the
// game shows it in place of that item's symbol. Items without art keep their symbol.
const files = import.meta.glob('../assets/art/*/*.{webp,png,jpg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const ART: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const m = /art\/([^/]+)\/([^/.]+)\.\w+$/.exec(path);
  if (m) ART[`${m[1]}:${m[2]}`] = url;
}

export type ArtKind = 'trinket' | 'spirit' | 'charter' | 'pack' | 'fortune' | 'collector';

export function artUrl(kind: ArtKind, id: string): string | null {
  return ART[`${kind}:${id}`] ?? null;
}

/** An <img> for the item's art, or '' when there is none (callers fall back to the symbol). */
export function artImg(kind: ArtKind, id: string): string {
  const u = artUrl(kind, id);
  return u ? `<img class="art-img" src="${u}" alt="" draggable="false">` : '';
}
