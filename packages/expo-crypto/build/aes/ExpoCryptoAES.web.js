import { registerWebModule, NativeModule } from 'expo';
import { SealedData } from './SealedData';
import { AESKeySize } from './aes.types';
import { base64ToUintArray, binaryInputBytes, bytesToHex, hexToUintArray, uint8ArrayToBase64, } from './web-utils';
const DEFAULT_IV_LENGTH = 12;
const DEFAULT_TAG_LENGTH = 16;
class EncryptionKey {
    key;
    keySize;
    constructor(key, size) {
        this.key = key;
        this.keySize = size;
    }
    static async generate(size) {
        const keySize = size ?? AESKeySize.AES256;
        const algorithm = { name: 'AES-GCM', length: keySize };
        const key = await crypto.subtle.generateKey(algorithm, true, ['encrypt', 'decrypt']);
        return new EncryptionKey(key, keySize);
    }
    static async import(input, encoding) {
        let bytes;
        if (typeof input === 'string') {
            bytes = encoding === 'base64' ? base64ToUintArray(input) : hexToUintArray(input);
        }
        else {
            bytes = input;
        }
        const key = await crypto.subtle.importKey('raw', bytes, 'AES-GCM', true, [
            'encrypt',
            'decrypt',
        ]);
        return new EncryptionKey(key, bytes.byteLength * 8);
    }
    async bytes() {
        const buffer = await crypto.subtle.exportKey('raw', this.key);
        return new Uint8Array(buffer);
    }
    async encoded(encoding) {
        const bytes = await this.bytes();
        const encoded = encoding === 'base64' ? uint8ArrayToBase64(bytes) : bytesToHex(bytes);
        return encoded;
    }
    get size() {
        return this.keySize;
    }
}
class AesCryptoModule extends NativeModule {
    EncryptionKey = EncryptionKey;
    SealedData = SealedData;
    async encryptAsync(plaintext, key, options = {}) {
        const { nonce = DEFAULT_IV_LENGTH, tagLength = DEFAULT_TAG_LENGTH, additionalData: aad, } = options;
        const iv = typeof nonce === 'number'
            ? crypto.getRandomValues(new Uint8Array(nonce))
            : binaryInputBytes(nonce);
        const baseParams = { name: 'AES-GCM', iv, tagLength: tagLength * 8 };
        // workaround for invalid AAD format error when it's present but undefined
        const gcmParams = aad
            ? {
                ...baseParams,
                additionalData: binaryInputBytes(aad),
            }
            : baseParams;
        const ciphertextWithTag = await crypto.subtle.encrypt(gcmParams, key.key, binaryInputBytes(plaintext));
        return SealedData.fromParts(iv, ciphertextWithTag, tagLength);
    }
    async decryptAsync(sealedData, key, options = {}) {
        const { additionalData: aad, output } = options;
        // workaround for invalid AAD format error when it's present but undefined
        const iv = await sealedData.iv();
        const baseParams = {
            name: 'AES-GCM',
            iv: iv,
            tagLength: sealedData.tagSize * 8,
        };
        const gcmParams = aad
            ? {
                ...baseParams,
                additionalData: binaryInputBytes(aad),
            }
            : baseParams;
        const taggedCiphertext = await sealedData.ciphertext({ includeTag: true });
        const plaintextBuffer = await crypto.subtle.decrypt(gcmParams, key.key, taggedCiphertext);
        const useBase64 = output === 'base64';
        const bytes = new Uint8Array(plaintextBuffer);
        return useBase64 ? uint8ArrayToBase64(bytes) : bytes;
    }
}
export default registerWebModule(AesCryptoModule, 'ExpoCryptoAES');
//# sourceMappingURL=ExpoCryptoAES.web.js.map