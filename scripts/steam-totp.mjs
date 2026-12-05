// A Steam Guard login code for the build account, from its mobile-authenticator "shared secret" (base64).
// The upload job logs in to Steam with it, because steamcmd cannot answer a Steam Guard prompt.
//
//   STEAM_SHARED_SECRET=... node scripts/steam-totp.mjs      prints the 5-character code
import { createHmac } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const ALPHABET = '23456789BCDFGHJKMNPQRTVWXY';

/** The code for the 30-second window containing `nowMs`. */
export function steamTotp(sharedSecretB64, nowMs = Date.now()) {
  const key = Buffer.from(sharedSecretB64, 'base64');
  if (!key.length) throw new Error('the shared secret is empty or not base64');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(nowMs / 1000 / 30)));
  const mac = createHmac('sha1', key).update(counter).digest();
  let n = mac.readUInt32BE(mac[19] & 0x0f) & 0x7fffffff;
  let code = '';
  for (let i = 0; i < 5; i++) { code += ALPHABET[n % ALPHABET.length]; n = Math.floor(n / ALPHABET.length); }
  return code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { process.stdout.write(steamTotp(process.env.STEAM_SHARED_SECRET ?? '')); } catch (err) { console.error(`::error::${err.message}`); process.exit(1); }
}
