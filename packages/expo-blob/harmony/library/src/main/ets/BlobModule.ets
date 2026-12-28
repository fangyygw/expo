import {
  AsyncFunction,
  Class,
  Constructor,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
} from '@expo-rnoh/expo-modules-core';
import {
  Blob,
  BufferBlobPart,
  extractBinaryBytes,
  InternalBlobPart,
  NestedBlobPart,
  StringBlobPart,
  toNativeNewlines,
} from './Blob';

function parseBlobParts(rawParts: Object[], nativeNewlines: boolean): InternalBlobPart[] {
  const parts: InternalBlobPart[] = [];
  for (let i = 0; i < rawParts.length; i++) {
    const item = rawParts[i];
    if (typeof item === 'string') {
      parts.push(new StringBlobPart(nativeNewlines ? toNativeNewlines(item) : item));
    } else if (item instanceof Blob) {
      parts.push(new NestedBlobPart(item));
    } else if (item !== null && item !== undefined) {
      const bytes = extractBinaryBytes(item);
      if (bytes !== null) {
        parts.push(new BufferBlobPart(bytes));
      } else {
        const text = String(item);
        parts.push(new StringBlobPart(nativeNewlines ? toNativeNewlines(text) : text));
      }
    }
  }
  return parts;
}

function readOptionalIndex(value: Object | null | undefined, fallback: number, size: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return fallback;
  }
  const truncated = Math.trunc(value);
  if (truncated < 0) {
    return Math.max(size + truncated, 0);
  }
  return Math.min(truncated, size);
}

export class BlobModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBlob');

      Class('Blob', () => {
        Constructor((args: Object[]): Blob => {
          const rawParts = args.length > 0 && Array.isArray(args[0]) ? args[0] as Object[] : [];
          let rawType = '';
          let nativeNewlines = false;
          if (args.length > 1 && args[1] !== null && args[1] !== undefined && typeof args[1] === 'object') {
            const options = args[1] as Record<string, Object>;
            const typeVal = options.type;
            if (typeof typeVal === 'string') {
              rawType = typeVal;
            }
            const endingsVal = options.endings;
            if (typeof endingsVal === 'string' && endingsVal === 'native') {
              nativeNewlines = true;
            }
          }
          return new Blob(parseBlobParts(rawParts, nativeNewlines), rawType);
        });

        Property('size', (args: Object[]): number => {
          const blob = args[0] as Blob;
          return blob.size;
        });

        Property('type', (args: Object[]): string => {
          const blob = args[0] as Blob;
          return blob.type;
        });

        Function('slice', (args: Object[]): Blob => {
          const blob = args[0] as Blob;
          const total = blob.size;
          const sliceStart = args.length > 1 ? readOptionalIndex(args[1], 0, total) : 0;
          const sliceEnd = args.length > 2 ? readOptionalIndex(args[2], total, total) : total;
          const contentType = args.length > 3 && typeof args[3] === 'string' ? args[3] as string : '';
          return blob.slice(sliceStart, sliceEnd, contentType);
        });

        AsyncFunction('bytes', async (args: Object[]): Promise<Uint8Array> => {
          const blob = args[0] as Blob;
          return blob.bytes();
        });

        AsyncFunction('text', async (args: Object[]): Promise<string> => {
          const blob = args[0] as Blob;
          return blob.text();
        });
      });
    });
  }
}
