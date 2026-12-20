function normalizeMimeType(rawType?: string): string {
  if (!rawType) {
    return '';
  }
  for (let i = 0; i < rawType.length; i++) {
    const code = rawType.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) {
      return '';
    }
  }
  return rawType.toLowerCase();
}

function encodeUtf8(value: string): Uint8Array<ArrayBuffer> {
  if (typeof TextEncoder !== 'undefined') {
    const encoded = new TextEncoder().encode(value);
    const out = new Uint8Array(new ArrayBuffer(encoded.byteLength));
    out.set(encoded);
    return out;
  }
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    let code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < value.length) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i++;
      }
    }
    if (code <= 0x7f) {
      bytes.push(code);
    } else if (code <= 0x7ff) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code <= 0xffff) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  const out = new Uint8Array(new ArrayBuffer(bytes.length));
  out.set(bytes);
  return out;
}

function decodeUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8').decode(bytes);
  }
  let result = '';
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++]!;
    if (b0 < 0x80) {
      result += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0 && i < bytes.length) {
      const b1 = bytes[i++]!;
      result += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if ((b0 & 0xf0) === 0xe0 && i + 1 < bytes.length) {
      const b1 = bytes[i++]!;
      const b2 = bytes[i++]!;
      result += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
    } else if ((b0 & 0xf8) === 0xf0 && i + 2 < bytes.length) {
      const b1 = bytes[i++]!;
      const b2 = bytes[i++]!;
      const b3 = bytes[i++]!;
      let code = ((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f);
      code -= 0x10000;
      result += String.fromCharCode(0xd800 + (code >> 10), 0xdc00 + (code & 0x3ff));
    } else {
      result += '\ufffd';
    }
  }
  return result;
}

function toBytes(part: BlobPart): Uint8Array {
  if (part instanceof HarmonyBlob) {
    return part.readInternalBytes();
  }
  if (typeof part === 'string') {
    return encodeUtf8(part);
  }
  if (part instanceof ArrayBuffer) {
    return new Uint8Array(part);
  }
  if (ArrayBuffer.isView(part)) {
    return new Uint8Array(part.buffer, part.byteOffset, part.byteLength);
  }
  return encodeUtf8(String(part));
}

function clampSliceIndex(value: number | undefined, length: number, fallback: number): number {
  if (value === undefined) {
    return fallback;
  }
  const intVal = Math.trunc(value);
  if (intVal < 0) {
    return Math.max(length + intVal, 0);
  }
  return Math.min(intVal, length);
}

/**
 * WinterCG-compatible pure JS Blob for HarmonyOS where React Native's native Blob
 * does not accept raw Uint8Array / ArrayBuffer parts directly.
 */
export class HarmonyBlob implements Blob {
  private readonly _bytes: Uint8Array<ArrayBuffer>;
  readonly type: string;

  constructor(parts: BlobPart[] = [], options: BlobPropertyBag = {}) {
    const chunks = parts.map(toBytes);
    let total = 0;
    for (const chunk of chunks) {
      total += chunk.byteLength;
    }
    const merged = new Uint8Array(new ArrayBuffer(total));
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    this._bytes = merged;
    this.type = normalizeMimeType(options.type);
  }

  get size(): number {
    return this._bytes.byteLength;
  }

  get [Symbol.toStringTag](): string {
    return 'Blob';
  }

  /**
   * @internal Returns a cloned view for sibling HarmonyBlob construction.
   */
  readInternalBytes(): Uint8Array<ArrayBuffer> {
    const copy = new Uint8Array(new ArrayBuffer(this._bytes.byteLength));
    copy.set(this._bytes);
    return copy;
  }

  slice(start?: number, end?: number, contentType?: string): Blob {
    const length = this._bytes.byteLength;
    const relativeStart = clampSliceIndex(start, length, 0);
    const relativeEnd = clampSliceIndex(end, length, length);
    const span = Math.max(relativeEnd - relativeStart, 0);
    const sliced = new Uint8Array(new ArrayBuffer(span));
    if (span > 0) {
      sliced.set(this._bytes.subarray(relativeStart, relativeStart + span));
    }
    return new HarmonyBlob([sliced], { type: contentType });
  }

  async text(): Promise<string> {
    return decodeUtf8(this._bytes);
  }

  async bytes(): Promise<Uint8Array<ArrayBuffer>> {
    return this.readInternalBytes();
  }

  async arrayBuffer(): Promise<ArrayBuffer> {
    return this.readInternalBytes().buffer;
  }

  stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
    const payload = this.readInternalBytes();
    return new ReadableStream<Uint8Array<ArrayBuffer>>({
      start(controller) {
        if (payload.byteLength > 0) {
          controller.enqueue(payload);
        }
        controller.close();
      },
    });
  }
}

function findSequence(haystack: Uint8Array, needle: Uint8Array, start: number): number {
  if (needle.length === 0 || start > haystack.length - needle.length) {
    return -1;
  }
  outer: for (let i = start; i <= haystack.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) {
        continue outer;
      }
    }
    return i;
  }
  return -1;
}

function extractHeaderParam(headerValue: string, paramName: string): string | undefined {
  const regex = new RegExp(`;\\s*${paramName}\\s*=\\s*(?:"([^"]*)"|([^;\\s]+))`, 'i');
  const match = regex.exec(headerValue);
  return match ? (match[1] ?? match[2]) : undefined;
}

/**
 * Fallback parser for `File.formData()` on HarmonyOS if React Native's `Response`
 * rejects an `ArrayBuffer` body. Supports `application/x-www-form-urlencoded` and
 * `multipart/form-data`.
 */
export function parseHarmonyFormData(
  bytes: Uint8Array,
  contentType: string,
  originalError: unknown
): FormData {
  const normalized = contentType.trim();
  const mime = normalized.split(';')[0]?.trim().toLowerCase() ?? '';
  if (mime === 'application/x-www-form-urlencoded') {
    const form = new FormData();
    const raw = decodeUtf8(bytes);
    if (raw.length > 0) {
      for (const pair of raw.split('&')) {
        if (!pair) continue;
        const eq = pair.indexOf('=');
        const rawKey = eq >= 0 ? pair.slice(0, eq) : pair;
        const rawVal = eq >= 0 ? pair.slice(eq + 1) : '';
        const key = decodeURIComponent(rawKey.replace(/\+/g, '%20'));
        const val = decodeURIComponent(rawVal.replace(/\+/g, '%20'));
        form.append(key, val);
      }
    }
    return form;
  }
  if (mime === 'multipart/form-data') {
    const boundary = extractHeaderParam(normalized, 'boundary');
    if (!boundary) {
      throw new TypeError('Could not parse content as FormData: missing multipart boundary');
    }
    const form = new FormData();
    const delimiter = encodeUtf8('--' + boundary);
    const headerSep = new Uint8Array([13, 10, 13, 10]); // \r\n\r\n
    let cursor = findSequence(bytes, delimiter, 0);
    while (cursor !== -1) {
      let partStart = cursor + delimiter.length;
      if (bytes[partStart] === 45 && bytes[partStart + 1] === 45) {
        break; // closing boundary --
      }
      if (bytes[partStart] === 13 && bytes[partStart + 1] === 10) {
        partStart += 2;
      } else if (bytes[partStart] === 10) {
        partStart += 1;
      }
      const nextBoundary = findSequence(bytes, delimiter, partStart);
      if (nextBoundary === -1) {
        break;
      }
      let partEnd = nextBoundary;
      if (partEnd >= partStart + 2 && bytes[partEnd - 2] === 13 && bytes[partEnd - 1] === 10) {
        partEnd -= 2;
      } else if (partEnd >= partStart + 1 && bytes[partEnd - 1] === 10) {
        partEnd -= 1;
      }
      const partBytes = bytes.subarray(partStart, partEnd);
      const sepIndex = findSequence(partBytes, headerSep, 0);
      if (sepIndex !== -1) {
        const headerText = decodeUtf8(partBytes.subarray(0, sepIndex));
        const bodySlice = partBytes.subarray(sepIndex + headerSep.length);
        let disposition = '';
        let partContentType = '';
        for (const line of headerText.split(/\r?\n/)) {
          const colon = line.indexOf(':');
          if (colon <= 0) continue;
          const name = line.slice(0, colon).trim().toLowerCase();
          const value = line.slice(colon + 1).trim();
          if (name === 'content-disposition') {
            disposition = value;
          } else if (name === 'content-type') {
            partContentType = value;
          }
        }
        const fieldName = extractHeaderParam(disposition, 'name');
        const fileName = extractHeaderParam(disposition, 'filename');
        if (fieldName !== undefined) {
          if (fileName !== undefined) {
            const copy = new Uint8Array(new ArrayBuffer(bodySlice.byteLength));
            copy.set(bodySlice);
            const blob = new HarmonyBlob([copy], {
              type: partContentType || 'application/octet-stream',
            });
            form.append(fieldName, blob, fileName);
          } else {
            form.append(fieldName, decodeUtf8(bodySlice));
          }
        }
      }
      cursor = nextBoundary;
    }
    return form;
  }
  if (originalError instanceof Error) {
    throw originalError;
  }
  throw new TypeError(`Could not parse content as FormData (Content-Type: ${contentType || 'none'})`);
}
