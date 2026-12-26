import { CodedError } from 'expo-modules-core';
import type { AESSealedDataConfig, BinaryInput, GCMTagByteLength } from './aes.types';
import {binaryInputBytes, uint8ArrayToBase64} from './web-utils';
const DEFAULT_IV_LENGTH=12;
const DEFAULT_TAG_LENGTH=16;
const defaultConfig: AESSealedDataConfig = {
  ivLength: DEFAULT_IV_LENGTH,
  tagLength: DEFAULT_TAG_LENGTH,
};

export class SealedData {
  private bytes: Uint8Array;
  private config: AESSealedDataConfig;

  private constructor(bytes: Uint8Array, config: AESSealedDataConfig) {
    this.bytes = bytes;
    this.config = config;
  }

  static fromCombined(combined: BinaryInput, config?: AESSealedDataConfig): SealedData {
    const bytes = binaryInputBytes(combined);
    const sealedConfig = config ?? defaultConfig;
    const minimumLength = sealedConfig.ivLength + sealedConfig.tagLength;

    if (bytes.byteLength < minimumLength) {
      throw new CodedError(
        'ERR_INVALID_SEALED_DATA_CONFIG',
        `Sealed data is ${bytes.byteLength} bytes, which is too short to hold a ${sealedConfig.ivLength}-byte IV and a ${sealedConfig.tagLength}-byte authentication tag. Pass the whole combined output of encryptAsync, or set ivLength and tagLength in the config to match how the data was sealed.`
      );
    }

    return new SealedData(bytes, sealedConfig);
  }

  static fromParts(
    iv: BinaryInput,
    ciphertext: BinaryInput,
    tag?: BinaryInput | GCMTagByteLength
  ): SealedData {
    const ciphertextBytes = binaryInputBytes(ciphertext);
    const ivBytes = binaryInputBytes(iv);
    const ivLength = ivBytes.byteLength;

    if (!tag) {
      tag = DEFAULT_TAG_LENGTH;
    }

    if (typeof tag === 'number') {
      const totalLength = ivLength + ciphertextBytes.byteLength;
      const combined = new Uint8Array(totalLength);
      combined.set(ivBytes);
      combined.set(ciphertextBytes, ivLength);

      const config: AESSealedDataConfig = {
        ivLength,
        tagLength: tag,
      };
      return new SealedData(combined, config);
    }

    const tagBytes = binaryInputBytes(tag);
    const tagLength = tagBytes.byteLength as GCMTagByteLength;
    const totalLength = ivLength + ciphertextBytes.byteLength + tagLength;

    const combined = new Uint8Array(totalLength);
    combined.set(ivBytes);
    combined.set(ciphertextBytes, ivLength);
    combined.set(tagBytes, totalLength - tagLength);

    return new SealedData(combined, { ivLength, tagLength });
  }

  get ivSize(): number {
    return this.config.ivLength;
  }
  get tagSize(): GCMTagByteLength {
    return this.config.tagLength;
  }
  get combinedSize(): number {
    return this.bytes.byteLength;
  }

  async iv(encoding?: 'bytes' | 'base64'): Promise<Uint8Array | string> {
    const useBase64 = encoding === 'base64';
    const bytes = this.bytes.subarray(0, this.ivSize);
    return useBase64 ? uint8ArrayToBase64(bytes) : bytes;
  }
  async tag(encoding?: 'bytes' | 'base64'): Promise<Uint8Array | string> {
    const useBase64 = encoding === 'base64';
    const offset = this.combinedSize - this.tagSize;
    const bytes = this.bytes.subarray(offset, offset + this.tagSize);
    return useBase64 ? uint8ArrayToBase64(bytes) : bytes;
  }
  async combined(encoding?: 'bytes' | 'base64'): Promise<Uint8Array | string> {
    const useBase64 = encoding === 'base64';
    const bytes = this.bytes.subarray();
    return useBase64 ? uint8ArrayToBase64(bytes) : bytes;
  }
  async ciphertext(options?: {
    includeTag?: boolean;
    encoding?: 'bytes' | 'base64';
  }): Promise<Uint8Array | string> {
    const includeTag = options?.includeTag ?? false;
    const useBase64 = options?.encoding === 'base64';

    const taggedCiphertextLength = this.combinedSize - this.ivSize;
    const ciphertextLength = includeTag
      ? taggedCiphertextLength
      : taggedCiphertextLength - this.tagSize;

    const bytes = this.bytes.subarray(this.ivSize, this.ivSize + ciphertextLength);
    return useBase64 ? uint8ArrayToBase64(bytes) : bytes;
  }
}

