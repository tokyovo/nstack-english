// The name of a text's audio file: the script that renders it, the content test and the app
// all derive it here, so the same text always finds the same file.

const offsetBasis = BigInt('0xcbf29ce484222325');
const prime = BigInt('0x100000001b3');
const mask = BigInt('0xffffffffffffffff');

/** The text as rendered and hashed: trimmed, NFC-normalised. */
export function audioText(text: string): string {
  return text.trim().normalize('NFC');
}

/** UTF-8 bytes, written out because TextEncoder is not on every JS engine the app runs on. */
function utf8(text: string): number[] {
  return [...text].flatMap((char) => {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) return [code];
    if (code < 0x800) return [0xc0 | (code >> 6), 0x80 | (code & 63)];
    if (code < 0x10000) return [0xe0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63)];
    return [0xf0 | (code >> 18), 0x80 | ((code >> 12) & 63), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63)];
  });
}

/** 16 hex characters of FNV-1a 64 over the UTF-8 bytes of `audioText(text)`. */
export function audioKey(text: string): string {
  let hash = offsetBasis;
  for (const byte of utf8(audioText(text))) {
    hash = ((hash ^ BigInt(byte)) * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}
