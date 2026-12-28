import { util } from '@kit.ArkTS';
import { cryptoFramework as crypto } from '@kit.CryptoArchitectureKit';
import {
  AsyncFunction,
  Class,
  ExpoError,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Property,
  SharedObject,
  StaticAsyncFunction,
  StaticFunction,
} from '@expo-rnoh/expo-modules-core';

const DEFAULT_IV_LENGTH: number = 12;
const DEFAULT_TAG_LENGTH: number = 16;
const HEX_KEY_REGEX: RegExp = new RegExp('^(?:[0-9a-f]{2})+$', 'i');

function algorithm(size: number): string {
  if (size !== 128 && size !== 192 && size !== 256) {
    throw new ExpoError('ERR_CRYPTO_KEY', 'Invalid AES key size');
  }
  return 'AES' + String(size);
}

function bytesToHex(bytes: Uint8Array): string {
  let out: string = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    const hex = bytes[i].toString(16);
    out += hex.length < 2 ? '0' + hex : hex;
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  if (!HEX_KEY_REGEX.test(hex)) {
    throw new ExpoError('ERR_CRYPTO_KEY', 'Invalid hexadecimal key');
  }
  const len = hex.length / 2;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = Number.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function copySlice(bytes: Uint8Array, start: number, end: number): Uint8Array {
  const view = bytes.subarray(start, end);
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy;
}

function toBinaryBytes(input: Object | null | undefined, label: string): Uint8Array {
  if (input === null || input === undefined) {
    throw new ExpoError('ERR_CRYPTO_INPUT', 'Expected binary input for ' + label);
  }
  if (input instanceof Uint8Array) {
    const raw = input as Uint8Array;
    const copy = new Uint8Array(raw.byteLength);
    copy.set(raw);
    return copy;
  }
  if (input instanceof ArrayBuffer) {
    const raw = new Uint8Array(input as ArrayBuffer);
    const copy = new Uint8Array(raw.byteLength);
    copy.set(raw);
    return copy;
  }
  if (typeof input === 'string') {
    const str = input as string;
    if (str.length === 0) {
      return new Uint8Array(0);
    }
    const decoded = new util.Base64Helper().decodeSync(str);
    const copy = new Uint8Array(decoded.byteLength);
    copy.set(decoded);
    return copy;
  }
  throw new ExpoError('ERR_CRYPTO_INPUT', 'Expected Uint8Array, ArrayBuffer, or base64 string for ' + label);
}

function isValidTagLength(tagLen: number): boolean {
  return (
    tagLen === 16 ||
    tagLen === 15 ||
    tagLen === 14 ||
    tagLen === 13 ||
    tagLen === 12 ||
    tagLen === 8 ||
    tagLen === 4
  );
}

function encodeOutput(bytes: Uint8Array, encoding: string): Object {
  if (encoding === 'base64') {
    return new util.Base64Helper().encodeToStringSync(bytes);
  }
  return bytes;
}

export class ExpoEncryptionKey extends SharedObject {
  public readonly key: crypto.SymKey;
  public readonly size: number;

  constructor(key: crypto.SymKey, size: number) {
    super();
    this.__expo_module_name__ = 'ExpoCryptoAES';
    this.__expo_class_name__ = 'EncryptionKey';
    this.key = key;
    this.size = size;
  }

  public override getAdditionalMemoryPressure(): number {
    return Math.ceil(this.size / 8);
  }

  public override deallocate(): void {
    this.key.clearMem();
  }
}

export class ExpoSealedData extends SharedObject {
  public readonly combinedBytes: Uint8Array;
  public readonly ivLength: number;
  public readonly tagLength: number;

  constructor(combinedBytes: Uint8Array, ivLength: number, tagLength: number) {
    super();
    this.__expo_module_name__ = 'ExpoCryptoAES';
    this.__expo_class_name__ = 'SealedData';
    this.combinedBytes = combinedBytes;
    this.ivLength = ivLength;
    this.tagLength = tagLength;
  }

  public override getAdditionalMemoryPressure(): number {
    return this.combinedBytes.byteLength;
  }

  public getIv(encoding: string): Object {
    return encodeOutput(copySlice(this.combinedBytes, 0, this.ivLength), encoding);
  }

  public getTag(encoding: string): Object {
    const start = this.combinedBytes.byteLength - this.tagLength;
    return encodeOutput(copySlice(this.combinedBytes, start, this.combinedBytes.byteLength), encoding);
  }

  public getCombined(encoding: string): Object {
    return encodeOutput(copySlice(this.combinedBytes, 0, this.combinedBytes.byteLength), encoding);
  }

  public getCiphertext(includeTag: boolean, encoding: string): Object {
    const end = includeTag
      ? this.combinedBytes.byteLength
      : this.combinedBytes.byteLength - this.tagLength;
    return encodeOutput(copySlice(this.combinedBytes, this.ivLength, end), encoding);
  }
}

async function generateKeyImpl(size: number): Promise<ExpoEncryptionKey> {
  const key = await crypto.createSymKeyGenerator(algorithm(size)).generateSymKey();
  return new ExpoEncryptionKey(key, size);
}

async function importKeyImpl(args: Object[]): Promise<ExpoEncryptionKey> {
  const input: Object | undefined = args.length > 0 ? args[0] : undefined;
  const encoding: string = args.length > 1 && typeof args[1] === 'string'
    ? (args[1] as string)
    : 'hex';
  let bytes: Uint8Array;
  if (typeof input === 'string') {
    const str = input as string;
    if (encoding === 'base64') {
      const decoded = new util.Base64Helper().decodeSync(str);
      bytes = new Uint8Array(decoded.byteLength);
      bytes.set(decoded);
    } else if (encoding === 'hex') {
      bytes = hexToBytes(str);
    } else {
      throw new ExpoError('ERR_CRYPTO_ENCODING', 'Invalid key encoding');
    }
  } else {
    bytes = toBinaryBytes(input, 'keyBytes');
  }
  const size = bytes.byteLength * 8;
  const key = await crypto.createSymKeyGenerator(algorithm(size)).convertKey({ data: bytes });
  return new ExpoEncryptionKey(key, size);
}

function createSealedFromCombined(args: Object[]): ExpoSealedData {
  const bytes = toBinaryBytes(args.length > 0 ? args[0] : undefined, 'combined');
  let ivLength = DEFAULT_IV_LENGTH;
  let tagLength = DEFAULT_TAG_LENGTH;
  if (args.length > 1 && args[1] !== null && args[1] !== undefined && typeof args[1] === 'object') {
    const cfg = args[1] as Record<string, Object>;
    if (typeof cfg['ivLength'] === 'number') {
      ivLength = cfg['ivLength'] as number;
    }
    if (typeof cfg['tagLength'] === 'number') {
      tagLength = cfg['tagLength'] as number;
    }
  }
  if (ivLength < 0 || !isValidTagLength(tagLength)) {
    throw new ExpoError('ERR_INVALID_SEALED_DATA_CONFIG', 'Invalid sealed data configuration');
  }
  const minimumLength = ivLength + tagLength;
  if (bytes.byteLength < minimumLength) {
    throw new ExpoError(
      'ERR_INVALID_SEALED_DATA_CONFIG',
      'Sealed data is ' +
        String(bytes.byteLength) +
        ' bytes, which is too short to hold a ' +
        String(ivLength) +
        '-byte IV and a ' +
        String(tagLength) +
        '-byte authentication tag.'
    );
  }
  return new ExpoSealedData(bytes, ivLength, tagLength);
}

function createSealedFromParts(args: Object[]): ExpoSealedData {
  const iv = toBinaryBytes(args.length > 0 ? args[0] : undefined, 'iv');
  const ciphertext = toBinaryBytes(args.length > 1 ? args[1] : undefined, 'ciphertext');
  const rawTag: Object | null | undefined = args.length > 2 ? args[2] : undefined;

  if (rawTag === undefined || rawTag === null || typeof rawTag === 'number') {
    const tagLength = typeof rawTag === 'number' ? (rawTag as number) : DEFAULT_TAG_LENGTH;
    if (!isValidTagLength(tagLength)) {
      throw new ExpoError('ERR_INVALID_SEALED_DATA_CONFIG', 'Invalid GCM tag length');
    }
    if (ciphertext.byteLength < tagLength) {
      throw new ExpoError(
        'ERR_INVALID_SEALED_DATA_CONFIG',
        'Ciphertext with tag must be at least ' + String(tagLength) + ' bytes'
      );
    }
    const combined = new Uint8Array(iv.byteLength + ciphertext.byteLength);
    combined.set(iv, 0);
    combined.set(ciphertext, iv.byteLength);
    return new ExpoSealedData(combined, iv.byteLength, tagLength);
  }

  const tag = toBinaryBytes(rawTag, 'tag');
  if (!isValidTagLength(tag.byteLength)) {
    throw new ExpoError('ERR_INVALID_SEALED_DATA_CONFIG', 'Invalid GCM tag length');
  }
  const combined = new Uint8Array(iv.byteLength + ciphertext.byteLength + tag.byteLength);
  combined.set(iv, 0);
  combined.set(ciphertext, iv.byteLength);
  combined.set(tag, iv.byteLength + ciphertext.byteLength);
  return new ExpoSealedData(combined, iv.byteLength, tag.byteLength);
}

export class AesCryptoModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoCryptoAES');
      Class('EncryptionKey', () => {
        Property('size', (args: Object[]): number => {
          return (args[0] as ExpoEncryptionKey).size;
        });
        Property('id', (args: Object[]): number => {
          return (args[0] as ExpoEncryptionKey).sharedObjectId;
        });
        StaticAsyncFunction('generate', async (args: Object[]): Promise<ExpoEncryptionKey> => {
          const size = args.length > 0 && typeof args[0] === 'number' ? (args[0] as number) : 256;
          return await generateKeyImpl(size);
        });
        StaticAsyncFunction('import', async (args: Object[]): Promise<ExpoEncryptionKey> => {
          return await importKeyImpl(args);
        });
        AsyncFunction('bytes', async (args: Object[]): Promise<Uint8Array> => {
          const self = args[0] as ExpoEncryptionKey;
          const encoded = self.key.getEncoded().data;
          const copy = new Uint8Array(encoded.byteLength);
          copy.set(encoded);
          return copy;
        });
        AsyncFunction('encoded', async (args: Object[]): Promise<string> => {
          const self = args[0] as ExpoEncryptionKey;
          const encoding = args.length > 1 && typeof args[1] === 'string'
            ? (args[1] as string)
            : 'hex';
          const encoded = self.key.getEncoded().data;
          if (encoding === 'base64') {
            return await new util.Base64Helper().encodeToString(encoded);
          }
          if (encoding === 'hex') {
            return bytesToHex(encoded);
          }
          throw new ExpoError('ERR_CRYPTO_ENCODING', 'Invalid key encoding');
        });
      });
      Class('SealedData', () => {
        Property('ivSize', (args: Object[]): number => {
          return (args[0] as ExpoSealedData).ivLength;
        });
        Property('tagSize', (args: Object[]): number => {
          return (args[0] as ExpoSealedData).tagLength;
        });
        Property('combinedSize', (args: Object[]): number => {
          return (args[0] as ExpoSealedData).combinedBytes.byteLength;
        });
        StaticFunction('fromCombined', (args: Object[]): ExpoSealedData => {
          return createSealedFromCombined(args);
        });
        StaticFunction('fromParts', (args: Object[]): ExpoSealedData => {
          return createSealedFromParts(args);
        });
        AsyncFunction('iv', async (args: Object[]): Promise<Object> => {
          const self = args[0] as ExpoSealedData;
          const encoding = args.length > 1 && typeof args[1] === 'string'
            ? (args[1] as string)
            : 'bytes';
          return self.getIv(encoding);
        });
        AsyncFunction('tag', async (args: Object[]): Promise<Object> => {
          const self = args[0] as ExpoSealedData;
          const encoding = args.length > 1 && typeof args[1] === 'string'
            ? (args[1] as string)
            : 'bytes';
          return self.getTag(encoding);
        });
        AsyncFunction('combined', async (args: Object[]): Promise<Object> => {
          const self = args[0] as ExpoSealedData;
          const encoding = args.length > 1 && typeof args[1] === 'string'
            ? (args[1] as string)
            : 'bytes';
          return self.getCombined(encoding);
        });
        AsyncFunction('ciphertext', async (args: Object[]): Promise<Object> => {
          const self = args[0] as ExpoSealedData;
          let includeTag = false;
          let encoding = 'bytes';
          if (args.length > 1 && args[1] !== null && args[1] !== undefined && typeof args[1] === 'object') {
            const opts = args[1] as Record<string, Object>;
            if (typeof opts['includeTag'] === 'boolean') {
              includeTag = opts['includeTag'] as boolean;
            }
            if (typeof opts['encoding'] === 'string') {
              encoding = opts['encoding'] as string;
            }
          }
          return self.getCiphertext(includeTag, encoding);
        });
      });
      AsyncFunction('generateKey', async (args: Object[]): Promise<ExpoEncryptionKey> => {
        const size = args.length > 0 && typeof args[0] === 'number' ? (args[0] as number) : 256;
        return await generateKeyImpl(size);
      });
      AsyncFunction('importKey', async (args: Object[]): Promise<ExpoEncryptionKey> => {
        return await importKeyImpl(args);
      });
      AsyncFunction('encryptAsync', async (args: Object[]): Promise<ExpoSealedData> => {
        return await this.encrypt(args);
      });
      AsyncFunction('decryptAsync', async (args: Object[]): Promise<Object> => {
        return await this.decrypt(args);
      });
    });
  }

  private async encrypt(args: Object[]): Promise<ExpoSealedData> {
    const plainBytes = toBinaryBytes(args.length > 0 ? args[0] : undefined, 'plaintext');
    const keyRef = args.length > 1 ? args[1] : null;
    if (!(keyRef instanceof ExpoEncryptionKey)) {
      throw new ExpoError('ERR_CRYPTO_KEY', 'Expected EncryptionKey shared object');
    }
    let ivLength = DEFAULT_IV_LENGTH;
    let iv: Uint8Array | null = null;
    let aad = new Uint8Array(0);
    let tagLength = DEFAULT_TAG_LENGTH;

    if (args.length > 2 && args[2] !== null && args[2] !== undefined && typeof args[2] === 'object') {
      const opts = args[2] as Record<string, Object>;
      if (typeof opts['tagLength'] === 'number') {
        tagLength = opts['tagLength'] as number;
      }
      if (opts['nonce'] !== undefined && opts['nonce'] !== null) {
        const nonce = opts['nonce'];
        if (typeof nonce === 'number') {
          ivLength = nonce as number;
        } else {
          iv = toBinaryBytes(nonce, 'nonce');
        }
      }
      if (opts['additionalData'] !== undefined && opts['additionalData'] !== null) {
        aad = toBinaryBytes(opts['additionalData'], 'additionalData');
      }
    }

    if (tagLength !== DEFAULT_TAG_LENGTH) {
      throw new ExpoError('ERR_CRYPTO_TAG', 'Expected a 16 byte GCM tag');
    }
    if (iv === null) {
      if (!Number.isInteger(ivLength) || ivLength <= 0) {
        throw new ExpoError('ERR_CRYPTO_NONCE', 'Expected a positive integer nonce length');
      }
      const generated = crypto.createRandom().generateRandomSync(ivLength).data;
      iv = new Uint8Array(generated.byteLength);
      iv.set(generated);
    }

    const cipher = crypto.createCipher(algorithm(keyRef.size) + '|GCM|NoPadding');
    const params: crypto.GcmParamsSpec = {
      algName: 'GcmParamsSpec',
      iv: { data: iv },
      aad: { data: aad },
      authTag: { data: new Uint8Array(DEFAULT_TAG_LENGTH) },
    };
    await cipher.init(crypto.CryptoMode.ENCRYPT_MODE, keyRef.key, params);
    const result = await cipher.doFinal(plainBytes.byteLength > 0 ? { data: plainBytes } : null);
    const output = result.data;
    if (output.byteLength !== plainBytes.byteLength + DEFAULT_TAG_LENGTH) {
      throw new ExpoError('ERR_CRYPTO_ENCRYPT', 'Unexpected AES-GCM output length');
    }
    const combined = new Uint8Array(iv.byteLength + output.byteLength);
    combined.set(iv, 0);
    combined.set(output, iv.byteLength);
    return new ExpoSealedData(combined, iv.byteLength, DEFAULT_TAG_LENGTH);
  }

  private async decrypt(args: Object[]): Promise<Object> {
    const sealedRef = args.length > 0 ? args[0] : null;
    if (!(sealedRef instanceof ExpoSealedData)) {
      throw new ExpoError('ERR_CRYPTO_SEALED_DATA', 'Expected SealedData shared object');
    }
    const keyRef = args.length > 1 ? args[1] : null;
    if (!(keyRef instanceof ExpoEncryptionKey)) {
      throw new ExpoError('ERR_CRYPTO_KEY', 'Expected EncryptionKey shared object');
    }
    let outputFormat = 'bytes';
    let aad = new Uint8Array(0);
    if (args.length > 2 && args[2] !== null && args[2] !== undefined && typeof args[2] === 'object') {
      const opts = args[2] as Record<string, Object>;
      if (typeof opts['output'] === 'string') {
        outputFormat = opts['output'] as string;
      }
      if (opts['additionalData'] !== undefined && opts['additionalData'] !== null) {
        aad = toBinaryBytes(opts['additionalData'], 'additionalData');
      }
    }

    const sealed = sealedRef as ExpoSealedData;
    if (sealed.tagLength !== DEFAULT_TAG_LENGTH) {
      throw new ExpoError('ERR_CRYPTO_TAG', 'Expected a 16 byte GCM tag');
    }
    const combined = sealed.combinedBytes;
    const iv = copySlice(combined, 0, sealed.ivLength);
    const tagStart = combined.byteLength - sealed.tagLength;
    const ciphertext = copySlice(combined, sealed.ivLength, tagStart);
    const tag = copySlice(combined, tagStart, combined.byteLength);

    const cipher = crypto.createCipher(algorithm(keyRef.size) + '|GCM|NoPadding');
    const params: crypto.GcmParamsSpec = {
      algName: 'GcmParamsSpec',
      iv: { data: iv },
      aad: { data: aad },
      authTag: { data: tag },
    };
    await cipher.init(crypto.CryptoMode.DECRYPT_MODE, keyRef.key, params);
    const result = await cipher.doFinal(ciphertext.byteLength > 0 ? { data: ciphertext } : null);
    const copy = new Uint8Array(result.data.byteLength);
    copy.set(result.data);
    return encodeOutput(copy, outputFormat);
  }
}
