import { ExpoFetchModule } from './ExpoFetchModule';

export function isReactNativeBlobGlobal(): boolean {
  try {
    return globalThis.Blob === require('react-native/Libraries/Blob/Blob').default;
  } catch {
    return false;
  }
}

function createHarmonyBlob(buffer: ArrayBuffer, type: string): Blob {
  const bytes = new Uint8Array(buffer.slice(0));
  const lastModified = Date.now();
  const buildSlice = (sliceBytes: Uint8Array, sliceType: string): Blob => {
    const prototype =
      typeof globalThis.Blob === 'function' ? globalThis.Blob.prototype : Object.prototype;
    const blob = Object.create(prototype);
    let closed = false;
    const ensureOpen = () => {
      if (closed) {
        throw new Error('Blob has been closed and is no longer available');
      }
    };
    const copyBuffer = (): ArrayBuffer => {
      ensureOpen();
      return sliceBytes.slice().buffer;
    };
    Object.defineProperties(blob, {
      size: { get: () => (closed ? 0 : sliceBytes.byteLength), enumerable: true },
      type: { value: sliceType, enumerable: true },
      lastModified: { value: lastModified, enumerable: true },
      arrayBuffer: { value: async () => copyBuffer(), enumerable: true },
      bytes: { value: async () => new Uint8Array(copyBuffer()), enumerable: true },
      text: {
        value: async () => new TextDecoder().decode(copyBuffer()),
        enumerable: true,
      },
      slice: {
        value: (start?: number, end?: number, contentType = '') => {
          ensureOpen();
          const len = sliceBytes.byteLength;
          const relativeStart =
            start === undefined
              ? 0
              : start < 0
                ? Math.max(len + start, 0)
                : Math.min(start, len);
          const relativeEnd =
            end === undefined ? len : end < 0 ? Math.max(len + end, 0) : Math.min(end, len);
          const span = Math.max(relativeEnd - relativeStart, 0);
          return buildSlice(sliceBytes.subarray(relativeStart, relativeStart + span), contentType);
        },
        enumerable: true,
      },
      stream: {
        value: () =>
          new ReadableStream<Uint8Array<ArrayBuffer>>({
            start(controller) {
              try {
                controller.enqueue(new Uint8Array(copyBuffer()));
                controller.close();
              } catch (error) {
                controller.error(error);
              }
            },
          }),
        enumerable: true,
      },
      close: {
        value: () => {
          closed = true;
        },
        enumerable: true,
      },
      [Symbol.toStringTag]: { value: 'Blob', configurable: true },
    });
    return blob as Blob;
  };
  return buildSlice(bytes, type);
}

/**
 * react-native's `Blob` cannot be created from binary data in JS, so store the
 * bytes in its native blob store and reference them, like XHR responses do.
 * TODO(kudo,20260706): remove this when we install expo-blob as globalThis.Blob
 */
export async function createReactNativeBlobAsync(buffer: ArrayBuffer, type: string): Promise<Blob> {
  if (process.env.EXPO_OS === 'harmony') {
    return createHarmonyBlob(buffer, type);
  }
  const BlobManager = require('react-native/Libraries/Blob/BlobManager').default;
  const blobId: string = await ExpoFetchModule.unstable_createBlobData(new Uint8Array(buffer));
  return BlobManager.createFromOptions({
    blobId,
    offset: 0,
    size: buffer.byteLength,
    type,
    lastModified: Date.now(),
  });
}
