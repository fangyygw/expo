import { util } from '@kit.ArkTS';
import { ExpoError } from '@expo-rnoh/expo-modules-core';

export interface Payload {
  bytes: Uint8Array;
  signature: string;
}

function malformed(): ExpoError {
  return new ExpoError('ERR_UPDATES_MULTIPART', 'Invalid multipart update response');
}

function matches(bytes: Uint8Array, offset: number, needle: string): boolean {
  if (offset + needle.length > bytes.length) return false;
  for (let i = 0; i < needle.length; i++) {
    if (bytes[offset + i] !== needle.charCodeAt(i)) return false;
  }
  return true;
}

function find(bytes: Uint8Array, start: number, needle: string): number {
  for (let i = start; i <= bytes.length - needle.length; i++) {
    if (bytes[i] === needle.charCodeAt(0) && matches(bytes, i, needle)) return i;
  }
  throw malformed();
}

// Boundary and header fields are ASCII. Never decode/re-encode the signed
// part, even if the JSON contains non-ASCII names or trailing whitespace.
export function signedPart(bytes: Uint8Array, contentType: string): Payload {
  const boundary = /;\s*boundary\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(contentType);
  const value = boundary ? (boundary[1] || boundary[2]) : '';
  if (!value || value.length > 70 || !/^[a-zA-Z0-9'()+_,.\/:=? -]+$/.test(value)) throw malformed();
  const marker = '--' + value;
  let offset = 0;
  let found: Payload | undefined = undefined;
  let count = 0;
  while (matches(bytes, offset, marker)) {
    offset += marker.length;
    if (matches(bytes, offset, '--')) {
      offset += 2;
      if (!found || (offset !== bytes.length && !(offset + 2 === bytes.length && matches(bytes, offset, '\r\n')))) {
        throw malformed();
      }
      return found;
    }
    if (++count > 16 || !matches(bytes, offset, '\r\n')) throw malformed();
    offset += 2;
    const end = find(bytes, offset, '\r\n\r\n');
    if (end - offset > 16384) throw malformed();
    const block = util.TextDecoder.create('utf-8').decodeToString(bytes.slice(offset, end));
    let name = '';
    let signature = '';
    for (const line of block.split('\r\n')) {
      const colon = line.indexOf(':');
      if (colon <= 0) throw malformed();
      const field = line.substring(0, colon).toLowerCase();
      const text = line.substring(colon + 1).trim();
      if (field === 'content-disposition') {
        const match = /(?:^|;)\s*name\s*=\s*(?:"([^"]+)"|([^;\s]+))/i.exec(text);
        if (!match || name) throw malformed();
        name = match[1] || match[2];
      } else if (field === 'expo-signature') {
        if (signature || !text) throw malformed();
        signature = text;
      }
    }
    if (!name) throw malformed();
    const start = end + 4;
    const next = find(bytes, start, '\r\n' + marker);
    if (name === 'manifest' || name === 'directive') {
      if (found || !signature || next === start) throw malformed();
      const part: Payload = { bytes: bytes.slice(start, next), signature: signature };
      found = part;
    } else if (name !== 'extensions') {
      // Only the preconfigured signing certificate is trusted.
      throw malformed();
    }
    offset = next + 2;
  }
  throw malformed();
}
