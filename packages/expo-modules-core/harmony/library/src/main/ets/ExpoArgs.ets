import { ExpoError } from './SharedObject';

export function requireString(args: Object[], index: number, label: string = 'argument'): string {
  if (index < 0 || index >= args.length) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Missing required string ' + label);
  }
  const value = args[index];
  if (typeof value !== 'string') {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected string for ' + label);
  }
  return value as string;
}

export function optionalString(args: Object[], index: number, fallback: string = ''): string {
  if (index < 0 || index >= args.length) {
    return fallback;
  }
  const value = args[index];
  if (value === null || value === undefined) {
    return fallback;
  }
  if (typeof value !== 'string') {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected string at index ' + String(index));
  }
  return value as string;
}

export function requireNumber(args: Object[], index: number, label: string = 'argument'): number {
  if (index < 0 || index >= args.length) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Missing required number ' + label);
  }
  const value = args[index];
  if (typeof value !== 'number' || !Number.isFinite(value as number)) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected finite number for ' + label);
  }
  return value as number;
}

export function optionalNumber(args: Object[], index: number, fallback: number = 0): number {
  if (index < 0 || index >= args.length) {
    return fallback;
  }
  const value = args[index];
  if (value === null || value === undefined) {
    return fallback;
  }
  if (typeof value !== 'number' || !Number.isFinite(value as number)) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected finite number at index ' + String(index));
  }
  return value as number;
}

export function requireBoolean(
  args: Object[],
  index: number,
  label: string = 'argument'
): boolean {
  if (index < 0 || index >= args.length) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Missing required boolean ' + label);
  }
  const value = args[index];
  if (typeof value !== 'boolean') {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected boolean for ' + label);
  }
  return value as boolean;
}

export function optionalBoolean(
  args: Object[],
  index: number,
  fallback: boolean = false
): boolean {
  if (index < 0 || index >= args.length) {
    return fallback;
  }
  const value = args[index];
  if (value === null || value === undefined) {
    return fallback;
  }
  if (typeof value !== 'boolean') {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected boolean at index ' + String(index));
  }
  return value as boolean;
}

export function requireBytes(
  args: Object[],
  index: number,
  label: string = 'argument'
): Uint8Array {
  if (index < 0 || index >= args.length) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Missing required binary buffer ' + label);
  }
  const item = args[index];
  if (item instanceof ArrayBuffer) {
    return new Uint8Array(item);
  }
  if (item instanceof Uint8Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Int8Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Uint8ClampedArray) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Int16Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Uint16Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Int32Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Uint32Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Float32Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof Float64Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof BigInt64Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof BigUint64Array) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  if (item instanceof DataView) {
    return new Uint8Array(item.buffer as ArrayBuffer, item.byteOffset, item.byteLength);
  }
  throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected ArrayBuffer or ArrayBufferView for ' + label);
}

export function requireArray(args: Object[], index: number, label: string = 'argument'): Object[] {
  if (index < 0 || index >= args.length) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Missing required array ' + label);
  }
  const value = args[index];
  if (!Array.isArray(value)) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected array for ' + label);
  }
  return value as Object[];
}

export function optionalRecord(args: Object[], index: number): Record<string, Object> | null {
  if (index < 0 || index >= args.length) {
    return null;
  }
  const value = args[index];
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new ExpoError('ERR_INVALID_ARGUMENT', 'Expected object record at index ' + String(index));
  }
  return value as Record<string, Object>;
}
