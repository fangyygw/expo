import { requireNativeModule } from 'expo-modules-core';
const native = requireNativeModule<{
  randomUUID(): string;
  digestStringAsync(algorithm: string, data: string, options: object): Promise<string>;
  getRandomValues(length: number): number[];
  digest(algorithm: string, bytes: number[]): number[];
}>('ExpoCrypto');

export default {
  randomUUID: native.randomUUID,
  digestStringAsync: native.digestStringAsync,
  getRandomValues<T extends ArrayBufferView>(view: T): T {
    const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    for (let offset = 0; offset < bytes.length; offset += 1024) {
      bytes.set(native.getRandomValues(Math.min(bytes.length - offset, 1024)), offset);
    }
    return view;
  },
  digest(algorithm: string, output: Uint8Array, input: ArrayBufferView) {
    const bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    output.set(native.digest(algorithm, Array.from(bytes)));
  },
};
