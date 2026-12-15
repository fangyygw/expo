import { DEFAULT_CHUNK_SIZE, normalizedContentType, preprocessOptions } from './utils';

type Part = string | ArrayBuffer | ArrayBufferView | Blob;

export class Blob {
  readonly type: string;
  private data: Uint8Array<ArrayBuffer>;
  constructor(parts: Iterable<Part> = [], options?: BlobPropertyBag) {
    if (parts === null || typeof parts !== 'object' || typeof parts[Symbol.iterator] !== 'function')
      throw new TypeError('Expected an iterable of blob parts');
    const config = preprocessOptions(options);
    this.type = config?.type ?? '';
    const chunks = Array.from(parts, (part) => {
      if (part instanceof Blob) return part.data;
      if (part instanceof ArrayBuffer) return new Uint8Array(part);
      if (ArrayBuffer.isView(part))
        return new Uint8Array(part.buffer, part.byteOffset, part.byteLength);
      const text = String(part);
      return new TextEncoder().encode(
        config?.endings === 'native' ? text.replace(/\r\n?/g, '\n') : text
      );
    });
    this.data = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0));
    let offset = 0;
    for (const chunk of chunks) {
      this.data.set(chunk, offset);
      offset += chunk.byteLength;
    }
  }
  get size() {
    return this.data.byteLength;
  }
  get [Symbol.toStringTag]() {
    return 'Blob';
  }
  toString() {
    return '[object Blob]';
  }
  slice(start?: number, end?: number, contentType?: string) {
    return new Blob([this.data.subarray(start, end)], { type: normalizedContentType(contentType) });
  }
  async bytes() {
    return this.data.slice();
  }
  async arrayBuffer() {
    return this.data.slice().buffer;
  }
  async text() {
    return new TextDecoder().decode(this.data);
  }
  stream() {
    const data = this.data;
    let position = 0;
    return new ReadableStream({
      type: 'bytes',
      pull(controller: ReadableByteStreamController) {
        if (position === data.length) {
          const request = controller.byobRequest;
          controller.close();
          request?.respond(0);
          return;
        }
        const end = Math.min(position + DEFAULT_CHUNK_SIZE, data.length);
        controller.enqueue(data.slice(position, end));
        position = end;
      },
    } as UnderlyingByteSource);
  }
}
