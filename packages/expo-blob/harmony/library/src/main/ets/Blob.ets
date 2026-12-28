import { util } from '@kit.ArkTS';
import { SharedObject } from '@expo-rnoh/expo-modules-core';

const DEFAULT_TYPE: string = '';

function validType(rawType: string): boolean {
  for (let i = 0; i < rawType.length; i++) {
    const code = rawType.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) {
      return false;
    }
  }
  return true;
}

export function normalizeBlobType(rawType: string): string {
  if (validType(rawType)) {
    return rawType.toLowerCase();
  }
  return DEFAULT_TYPE;
}

export function toNativeNewlines(input: string): string {
  let result = '';
  let prevCR = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charAt(i);
    if (ch === '\r') {
      result += '\n';
      prevCR = true;
      continue;
    }
    if (!prevCR || ch !== '\n') {
      result += ch;
    }
    prevCR = false;
  }
  return result;
}

function copyBytesFromBuffer(buffer: ArrayBuffer, byteOffset: number, byteLength: number): Uint8Array {
  if (byteLength === 0) {
    return new Uint8Array(0);
  }
  const src = new Uint8Array(buffer, byteOffset, byteLength);
  const copy = new Uint8Array(byteLength);
  copy.set(src);
  return copy;
}

export function extractBinaryBytes(item: Object): Uint8Array | null {
  if (item instanceof ArrayBuffer) {
    return copyBytesFromBuffer(item, 0, item.byteLength);
  }
  if (item instanceof Uint8Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Int8Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Uint8ClampedArray) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Int16Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Uint16Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Int32Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Uint32Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Float32Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Float64Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof BigInt64Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof BigUint64Array) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof DataView) {
    return copyBytesFromBuffer(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  return null;
}

export abstract class InternalBlobPart {
  public abstract size(): number;
  public abstract copyTo(target: Uint8Array, offset: number): number;
  public abstract offsetSlice(start: number, end: number, offset: number): InternalBlobPart;
}

export class BufferBlobPart extends InternalBlobPart {
  private buffer: Uint8Array;

  constructor(buffer: Uint8Array) {
    super();
    this.buffer = buffer;
  }

  public override size(): number {
    return this.buffer.byteLength;
  }

  public override copyTo(target: Uint8Array, offset: number): number {
    if (this.buffer.byteLength > 0) {
      target.set(this.buffer, offset);
    }
    return offset + this.buffer.byteLength;
  }

  public override offsetSlice(start: number, end: number, offset: number): InternalBlobPart {
    const len = this.buffer.byteLength;
    const startIndex = Math.max(start - offset, 0);
    const endIndex = Math.min(end - offset, len);
    if (startIndex === 0 && endIndex === len) {
      return this;
    }
    const copy = new Uint8Array(Math.max(endIndex - startIndex, 0));
    if (copy.byteLength > 0) {
      copy.set(this.buffer.subarray(startIndex, endIndex));
    }
    return new BufferBlobPart(copy);
  }
}

export class StringBlobPart extends InternalBlobPart {
  private textValue: string;
  private cached: Uint8Array | null = null;

  constructor(textValue: string) {
    super();
    this.textValue = textValue;
  }

  private getBytes(): Uint8Array {
    if (this.cached === null) {
      this.cached = this.textValue.length === 0
        ? new Uint8Array(0)
        : new util.TextEncoder().encodeInto(this.textValue);
    }
    return this.cached;
  }

  public override size(): number {
    return this.getBytes().byteLength;
  }

  public override copyTo(target: Uint8Array, offset: number): number {
    const bytes = this.getBytes();
    if (bytes.byteLength > 0) {
      target.set(bytes, offset);
    }
    return offset + bytes.byteLength;
  }

  public override offsetSlice(start: number, end: number, offset: number): InternalBlobPart {
    const bytes = this.getBytes();
    const startIndex = Math.max(start - offset, 0);
    const endIndex = Math.min(end - offset, bytes.byteLength);
    if (startIndex === 0 && endIndex === bytes.byteLength) {
      return this;
    }
    const copy = new Uint8Array(Math.max(endIndex - startIndex, 0));
    if (copy.byteLength > 0) {
      copy.set(bytes.subarray(startIndex, endIndex));
    }
    return new BufferBlobPart(copy);
  }
}

export class NestedBlobPart extends InternalBlobPart {
  private blob: Blob;

  constructor(blob: Blob) {
    super();
    this.blob = blob;
  }

  public override size(): number {
    return this.blob.size;
  }

  public override copyTo(target: Uint8Array, offset: number): number {
    return this.blob.writeBytesTo(target, offset);
  }

  public override offsetSlice(start: number, end: number, offset: number): InternalBlobPart {
    const len = this.blob.size;
    const startIndex = Math.max(start - offset, 0);
    const endIndex = Math.min(end - offset, len);
    if (startIndex === 0 && endIndex === len) {
      return this;
    }
    return new NestedBlobPart(this.blob.slice(startIndex, endIndex, DEFAULT_TYPE));
  }
}

export class Blob extends SharedObject {
  private blobParts: InternalBlobPart[];
  private cachedSize: number = -1;
  public readonly type: string;

  constructor(blobParts: InternalBlobPart[] = [], rawType: string = DEFAULT_TYPE) {
    super();
    this.blobParts = blobParts;
    this.type = normalizeBlobType(rawType);
  }

  public override getSharedObjectModuleName(): string {
    return 'ExpoBlob';
  }

  public override getSharedObjectClassName(): string {
    return 'Blob';
  }

  public get size(): number {
    if (this.cachedSize < 0) {
      let total = 0;
      for (let i = 0; i < this.blobParts.length; i++) {
        total += this.blobParts[i].size();
      }
      this.cachedSize = total;
    }
    return this.cachedSize;
  }

  public override getAdditionalMemoryPressure(): number {
    return this.size;
  }

  public override sharedObjectDidRelease(): void {
    this.blobParts = [];
    this.cachedSize = 0;
  }

  public writeBytesTo(target: Uint8Array, startOffset: number): number {
    let cursor = startOffset;
    for (let i = 0; i < this.blobParts.length; i++) {
      cursor = this.blobParts[i].copyTo(target, cursor);
    }
    return cursor;
  }

  public bytes(): Uint8Array {
    const total = this.size;
    if (total === 0) {
      return new Uint8Array(0);
    }
    const output = new Uint8Array(total);
    this.writeBytesTo(output, 0);
    return output;
  }

  public text(): string {
    const data = this.bytes();
    if (data.byteLength === 0) {
      return '';
    }
    return util.TextDecoder.create('utf-8').decodeToString(data);
  }

  public slice(start: number, end: number, contentType: string): Blob {
    const total = this.size;
    if (start <= 0 && end >= total) {
      return new Blob(this.blobParts.slice(), contentType);
    }
    if (start >= end) {
      return new Blob([], contentType);
    }
    let cursor = 0;
    const slicedParts: InternalBlobPart[] = [];
    for (let i = 0; i < this.blobParts.length; i++) {
      const part = this.blobParts[i];
      const partSize = part.size();
      if (cursor + partSize <= start) {
        cursor += partSize;
        continue;
      }
      if (cursor >= end) {
        break;
      }
      slicedParts.push(part.offsetSlice(start, end, cursor));
      cursor += partSize;
    }
    return new Blob(slicedParts, contentType);
  }
}
