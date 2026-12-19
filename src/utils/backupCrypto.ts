import type { FillMap } from '../types/chart';
import type { BackupDocument } from './debtCalculator';

export const ENCRYPTED_ENVELOPE_TYPE = 'kaza_encrypted_v1';

export interface VerificationCardData {
  fingerprint: string;
  shortCode: string;
  totalMarks: number;
  totalNotes: number;
  matrix: boolean[][];
}

export interface DiffMergeResult {
  mergedFills: FillMap;
  mergedTimestamps: Record<string, number>;
  mergedNotes: Record<number, string>;
  mergedFreezes: string[];
  addedMarks: number;
  updatedMarks: number;
  keptLocalMarks: number;
  mergedNoteCount: number;
  addedFreezes: number;
}

/**
 * Pure TypeScript SHA-256 implementation (FIPS 180-4) so encrypted offline backups
 * and checksum fingerprints work identically in Node tests, HTTP preview, and HTTPS.
 */
function rightRotate(value: number, amount: number): number {
  return (value >>> amount) | (value << (32 - amount));
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Bytes(message: Uint8Array): Uint8Array {
  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const bitLen = message.length * 8;
  const padLen = ((message.length + 9 + 63) & ~63);
  const padded = new Uint8Array(padLen);
  padded.set(message);
  padded[message.length] = 0x80;
  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(padLen - 8, highBits, false);
  view.setUint32(padLen - 4, lowBits, false);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < padLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rightRotate(w[i - 15], 7) ^ rightRotate(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rightRotate(w[i - 2], 17) ^ rightRotate(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
  return out;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function hmacSha256(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  const k = key.length > blockSize ? sha256Bytes(key) : key;
  const padded = new Uint8Array(blockSize);
  padded.set(k);
  const ipad = new Uint8Array(blockSize);
  const opad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i += 1) {
    ipad[i] = padded[i] ^ 0x36;
    opad[i] = padded[i] ^ 0x5c;
  }
  return sha256Bytes(concatBytes(opad, sha256Bytes(concatBytes(ipad, message))));
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function randomBytes(length: number): Uint8Array {
  const arr = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < length; i += 1) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return arr;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function deriveKey(passphrase: string, salt: Uint8Array, purpose: string): Uint8Array {
  let block = sha256Bytes(concatBytes(encoder.encode(`${purpose}|${passphrase}`), salt));
  for (let i = 0; i < 2048; i += 1) {
    const iter = new Uint8Array([i & 0xff, (i >> 8) & 0xff]);
    block = sha256Bytes(concatBytes(block, salt, iter));
  }
  return block;
}

function xorKeystream(input: Uint8Array, key: Uint8Array, salt: Uint8Array): Uint8Array {
  const out = new Uint8Array(input.length);
  let offset = 0;
  let counter = 0;
  while (offset < input.length) {
    const counterBytes = new Uint8Array([
      (counter >>> 24) & 0xff,
      (counter >>> 16) & 0xff,
      (counter >>> 8) & 0xff,
      counter & 0xff,
    ]);
    const block = sha256Bytes(concatBytes(key, salt, counterBytes));
    for (let i = 0; i < block.length && offset < input.length; i += 1, offset += 1) {
      out[offset] = input[offset] ^ block[i];
    }
    counter += 1;
  }
  return out;
}

function constantTimeEquals(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function isEncryptedBackupEnvelope(rawJson: string): boolean {
  try {
    const parsed = JSON.parse(rawJson) as { type?: string };
    return parsed && typeof parsed === 'object' && parsed.type === ENCRYPTED_ENVELOPE_TYPE;
  } catch {
    return false;
  }
}

export function encryptBackupJson(plainJson: string, passphrase: string): string {
  const trimmed = passphrase.trim();
  if (trimmed.length < 4) {
    throw new Error('Şifre en az 4 karakter olmalıdır.');
  }
  const salt = randomBytes(16);
  const encKey = deriveKey(trimmed, salt, 'enc');
  const macKey = deriveKey(trimmed, salt, 'mac');
  const plainBytes = encoder.encode(plainJson);
  const cipherBytes = xorKeystream(plainBytes, encKey, salt);
  const macBytes = hmacSha256(macKey, concatBytes(salt, cipherBytes));

  return JSON.stringify(
    {
      type: ENCRYPTED_ENVELOPE_TYPE,
      kdf: 'sha256-iter2048',
      salt: bytesToBase64(salt),
      mac: bytesToBase64(macBytes),
      data: bytesToBase64(cipherBytes),
      created_at: new Date().toISOString(),
    },
    null,
    2,
  );
}

export function decryptBackupIfEncrypted(rawJson: string, passphrase?: string): string {
  const parsed = JSON.parse(rawJson) as {
    type?: string;
    salt?: string;
    mac?: string;
    data?: string;
  };
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Geçersiz yedek dosyası biçimi.');
  }
  if (parsed.type !== ENCRYPTED_ENVELOPE_TYPE) {
    return rawJson;
  }
  const trimmed = (passphrase ?? '').trim();
  if (!trimmed) {
    throw new Error('Bu yedek şifreli. Lütfen şifreyi girin.');
  }
  if (!parsed.salt || !parsed.mac || !parsed.data) {
    throw new Error('Şifreli yedek zarfı eksik veya bozulmuş.');
  }
  const salt = base64ToBytes(parsed.salt);
  const expectedMac = base64ToBytes(parsed.mac);
  const cipherBytes = base64ToBytes(parsed.data);

  const encKey = deriveKey(trimmed, salt, 'enc');
  const macKey = deriveKey(trimmed, salt, 'mac');
  const actualMac = hmacSha256(macKey, concatBytes(salt, cipherBytes));
  if (!constantTimeEquals(expectedMac, actualMac)) {
    throw new Error('Şifre hatalı veya yedek dosyası bozulmuş.');
  }
  const plainBytes = xorKeystream(cipherBytes, encKey, salt);
  return decoder.decode(plainBytes);
}

export function buildVerificationCard(params: {
  totalDebtDays: number;
  dailyTarget: number;
  includeVitir: boolean;
  fills: FillMap;
  markTimestamps: Record<string, number>;
  notes: Record<number, string>;
}): VerificationCardData {
  const sortedKeys = Object.keys(params.fills).sort();
  const noteKeys = Object.keys(params.notes)
    .map(Number)
    .sort((a, b) => a - b);

  const canonical = [
    `${params.totalDebtDays}|${params.dailyTarget}|${params.includeVitir ? 1 : 0}`,
    ...sortedKeys.map((k) => `${k}@${params.markTimestamps[k] ?? 0}`),
    ...noteKeys.map((nk) => `N${nk}:${(params.notes[nk] ?? '').length}`),
  ].join(';');

  const fingerprint = bytesToHex(sha256Bytes(encoder.encode(canonical)));
  const shortCode = `${fingerprint.slice(0, 4)}-${fingerprint.slice(4, 8)}-${fingerprint.slice(8, 12)}`;

  const bits: boolean[] = [];
  for (let i = 0; i < fingerprint.length; i += 1) {
    const nibble = parseInt(fingerprint[i], 16) || 0;
    bits.push((nibble & 8) !== 0, (nibble & 4) !== 0, (nibble & 2) !== 0, (nibble & 1) !== 0);
  }
  const size = 11;
  const matrix: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  let cursor = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c <= Math.floor(size / 2); c += 1) {
      const on = bits[cursor % bits.length];
      matrix[r][c] = on;
      matrix[r][size - 1 - c] = on;
      cursor += 1;
    }
  }
  for (const [cr, cc] of [
    [0, 0],
    [0, size - 2],
    [size - 2, 0],
  ]) {
    matrix[cr][cc] = true;
    matrix[cr][cc + 1] = true;
    matrix[cr + 1][cc] = true;
    matrix[cr + 1][cc + 1] = true;
  }

  return {
    fingerprint,
    shortCode,
    totalMarks: sortedKeys.length,
    totalNotes: noteKeys.length,
    matrix,
  };
}

export function buildBackupCsv(params: {
  fills: FillMap;
  markTimestamps: Record<string, number>;
  notes: Record<number, string>;
}): string {
  const lines = ['gun,vakit,kutu,renk_hex,isaretlenme_iso,not'];
  const keys = Object.keys(params.fills).sort();
  for (const key of keys) {
    const [dayStr, prayer, slotStr] = key.split(':');
    const day = Number(dayStr);
    const slot = Number(slotStr) + 1;
    const color = params.fills[key];
    const ts = params.markTimestamps[key];
    const iso = ts ? new Date(ts).toISOString() : '';
    const note = (params.notes[day] ?? '').replaceAll('"', '""');
    lines.push(`${day},${prayer},${slot},${color},${iso},"${note}"`);
  }
  return lines.join('\n');
}

export function mergeBackupDiff(
  local: {
    fills: FillMap;
    markTimestamps: Record<string, number>;
    notes: Record<number, string>;
    streakFreezes: string[];
  },
  incoming: BackupDocument & { streakFreezes?: string[] },
): DiffMergeResult {
  const mergedFills: FillMap = { ...local.fills };
  const mergedTimestamps: Record<string, number> = { ...local.markTimestamps };
  const mergedNotes: Record<number, string> = { ...local.notes };
  const freezeSet = new Set(local.streakFreezes);

  let addedMarks = 0;
  let updatedMarks = 0;
  let keptLocalMarks = 0;
  let mergedNoteCount = 0;
  let addedFreezes = 0;

  for (const [key, color] of Object.entries(incoming.fills ?? {})) {
    const incomingTs = incoming.markTimestamps?.[key] ?? 0;
    const localColor = mergedFills[key];
    const localTs = mergedTimestamps[key] ?? 0;
    if (!localColor) {
      mergedFills[key] = color;
      if (incomingTs) mergedTimestamps[key] = incomingTs;
      addedMarks += 1;
    } else if (incomingTs > localTs) {
      mergedFills[key] = color;
      mergedTimestamps[key] = incomingTs;
      updatedMarks += 1;
    } else {
      keptLocalMarks += 1;
    }
  }

  for (const [dayKey, noteText] of Object.entries(incoming.notes ?? {})) {
    const dayNum = Number(dayKey);
    if (!noteText || !noteText.trim()) continue;
    if (!mergedNotes[dayNum] || mergedNotes[dayNum].trim().length === 0) {
      mergedNotes[dayNum] = noteText;
      mergedNoteCount += 1;
    }
  }

  for (const fk of incoming.streakFreezes ?? []) {
    if (fk && !freezeSet.has(fk)) {
      freezeSet.add(fk);
      addedFreezes += 1;
    }
  }

  return {
    mergedFills,
    mergedTimestamps,
    mergedNotes,
    mergedFreezes: Array.from(freezeSet).sort(),
    addedMarks,
    updatedMarks,
    keptLocalMarks,
    mergedNoteCount,
    addedFreezes,
  };
}
