import { requireNativeModule, SharedObject } from 'expo';
import crypto from '../ExpoCrypto.harmony';
import { SealedData } from './SealedData';
import type { AESKeySize, BinaryInput, AESDecryptOptions, GCMTagByteLength } from './aes.types';
import {
  base64ToUintArray,
  hexToUintArray,
  bytesToHex,
  uint8ArrayToBase64,
  binaryInputBytes,
} from './web-utils';

type Key = { id: number; size: AESKeySize };
type CipherArgs = [number, number, number[], number[], number[], number[]];
const api = requireNativeModule<{
  generate(size: number): Promise<Key>;
  importKey(bytes: number[]): Promise<Key>;
  bytes(id: number): Promise<number[]>;
  encryptAsync(...args: CipherArgs): Promise<number[]>;
  decryptAsync(...args: CipherArgs): Promise<number[]>;
}>('ExpoCryptoAES');
const Base = SharedObject as unknown as new (id: number) => {
  release(): void;
  __expo_shared_object_id__?: number;
};

class EncryptionKey extends Base {
  readonly size: AESKeySize;
  private constructor(key: Key) {
    super(key.id);
    this.size = key.size;
  }
  get id() {
    if (!this.__expo_shared_object_id__) throw new Error('Key released');
    return this.__expo_shared_object_id__;
  }
  static async generate(size: AESKeySize = 256) {
    return new EncryptionKey(await api.generate(size));
  }
  static async import(input: Uint8Array | string, encoding: 'base64' | 'hex' = 'hex') {
    if (typeof input === 'string' && encoding === 'hex' && !/^(?:[0-9a-f]{2})+$/i.test(input))
      throw new TypeError('Invalid hexadecimal key');
    const bytes =
      typeof input === 'string'
        ? encoding === 'hex'
          ? hexToUintArray(input)
          : base64ToUintArray(input)
        : input;
    return new EncryptionKey(await api.importKey(Array.from(bytes)));
  }
  async bytes() {
    return Uint8Array.from(await api.bytes(this.id));
  }
  async encoded(encoding: 'base64' | 'hex') {
    const bytes = await this.bytes();
    return encoding === 'hex' ? bytesToHex(bytes) : uint8ArrayToBase64(bytes);
  }
}
function numbers(input?: BinaryInput) {
  return input ? Array.from(binaryInputBytes(input)) : [];
}
export default {
  EncryptionKey,
  SealedData,
  async encryptAsync(
    input: BinaryInput,
    key: EncryptionKey,
    options: {
      nonce?: number | BinaryInput;
      tagLength?: GCMTagByteLength;
      additionalData?: BinaryInput;
    } = {}
  ) {
    if ((options.tagLength ?? 16) !== 16) throw new RangeError('Expected a 16 byte GCM tag');
    const nonce = options.nonce ?? 12;
    const iv =
      typeof nonce === 'number'
        ? crypto.getRandomValues(new Uint8Array(nonce))
        : binaryInputBytes(nonce);
    const result = await api.encryptAsync(
      key.id,
      key.size,
      Array.from(iv),
      numbers(options.additionalData),
      numbers(input),
      []
    );
    if (result.length !== numbers(input).length + 16)
      throw new Error('Unexpected AES-GCM output length');
    return SealedData.fromParts(iv, Uint8Array.from(result), 16);
  },
  async decryptAsync(sealed: SealedData, key: EncryptionKey, options: AESDecryptOptions = {}) {
    const result = await api.decryptAsync(
      key.id,
      key.size,
      numbers(await sealed.iv()),
      numbers(options.additionalData),
      numbers(await sealed.ciphertext()),
      numbers(await sealed.tag())
    );
    const bytes = Uint8Array.from(result);
    return options.output === 'base64' ? uint8ArrayToBase64(bytes) : bytes;
  },
};
