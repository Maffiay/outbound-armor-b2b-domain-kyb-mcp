/**
 * VeilPolicy — Browser Cryptographic Primitives (Zero External Dependencies)
 * - Exact FIPS 180-4 SHA-256 (bit-for-bit identical to Node crypto.createHash('sha256'))
 * - Exact json-stable-stringify + Base58 codec
 * - Native WebCrypto Ed25519 signing & verification (Chrome 113+, Edge 113+, Safari 17+, Firefox 129+)
 */

const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE58_MAP = new Map([...BASE58_ALPHABET].map((ch, idx) => [ch, BigInt(idx)]));

export function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return '[' + value.map((item) => (item === undefined ? 'null' : stableStringify(item))).join(',') + ']';
  }
  const keys = Object.keys(value)
    .filter((k) => value[k] !== undefined)
    .sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
}

export function base58Encode(bytes) {
  if (!bytes || bytes.length === 0) return '';
  let leadingZeros = 0;
  while (leadingZeros < bytes.length && bytes[leadingZeros] === 0) leadingZeros++;
  let num = 0n;
  for (const b of bytes) num = (num << 8n) + BigInt(b);
  let out = '';
  while (num > 0n) {
    out = BASE58_ALPHABET[Number(num % 58n)] + out;
    num /= 58n;
  }
  return '1'.repeat(leadingZeros) + out;
}

export function base58Decode(str) {
  if (!str) return new Uint8Array(0);
  let leadingZeros = 0;
  while (leadingZeros < str.length && str[leadingZeros] === '1') leadingZeros++;
  let num = 0n;
  for (const ch of str) {
    const d = BASE58_MAP.get(ch);
    if (d === undefined) throw new Error(`Invalid Base58 char "${ch}"`);
    num = num * 58n + d;
  }
  const bytes = [];
  while (num > 0n) {
    bytes.push(Number(num & 0xffn));
    num >>= 8n;
  }
  bytes.reverse();
  const out = new Uint8Array(leadingZeros + bytes.length);
  out.set(bytes, leadingZeros);
  return out;
}

// Pure-JS FIPS 180-4 SHA-256 (synchronous, zero dependencies, bit-exact with Node crypto)
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

export function sha256BytesSync(str) {
  const utf8 = new TextEncoder().encode(str);
  const bitLen = utf8.length * 8;
  const paddedLen = Math.ceil((utf8.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(utf8);
  buf[utf8.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => ov.setUint32(idx * 4, val, false));
  return out;
}

export function sha256HexSync(str) {
  return [...sha256BytesSync(str)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function computePolicyHashSync(policy) {
  return sha256HexSync(stableStringify(policy));
}

export function buildOneClickDigestBrowser(quotePayload) {
  const merged = { ...(quotePayload.quoteRequest || {}), ...(quotePayload.quote || {}), timestamp: quotePayload.timestamp };
  const canonicalJson = stableStringify(merged);
  const hashBytes = sha256BytesSync(canonicalJson);
  return {
    canonicalJson,
    sha256Hex: [...hashBytes].map((b) => b.toString(16).padStart(2, '0')).join(''),
    messageBase58: base58Encode(hashBytes)
  };
}

export async function generateBrowserEd25519Demo(quotePayload) {
  const digest = buildOneClickDigestBrowser(quotePayload);
  if (globalThis.crypto?.subtle) {
    try {
      const kp = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
      const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
      const sigBuf = await crypto.subtle.sign({ name: 'Ed25519' }, kp.privateKey, new TextEncoder().encode(digest.messageBase58));
      const sigBytes = new Uint8Array(sigBuf);
      return {
        engine: 'WebCrypto Ed25519',
        publicKeyNear: 'ed25519:' + base58Encode(rawPub),
        signature: 'ed25519:' + base58Encode(sigBytes),
        digest
      };
    } catch {
      // Fallback handled by caller via /api/quote-demo if available
    }
  }
  return null;
}

export async function verifyBrowserEd25519(quotePayload, publicKeyNear) {
  try {
    const digest = buildOneClickDigestBrowser(quotePayload);
    const sigStr = (quotePayload.signature || '').replace(/^ed25519:/, '');
    const pubStr = (publicKeyNear || '').replace(/^ed25519:/, '');
    const sigBytes = base58Decode(sigStr);
    const pubBytes = base58Decode(pubStr);
    if (sigBytes.length !== 64 || pubBytes.length !== 32) {
      return { valid: false, reason: 'Invalid Ed25519 key or signature byte length', digest };
    }
    const pubKey = await crypto.subtle.importKey('raw', pubBytes, { name: 'Ed25519' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'Ed25519' }, pubKey, sigBytes, new TextEncoder().encode(digest.messageBase58));
    return {
      valid: ok,
      reason: ok
        ? 'WebCrypto Ed25519 Verified: zero field tampering on canonical 1Click quote payload.'
        : 'SIGNATURE MISMATCH: depositAddress or amount was altered after signing!',
      digest
    };
  } catch (err) {
    return { valid: false, reason: `Verification error: ${err.message}` };
  }
}
