import { requireNativeModule, SharedObject } from 'expo';
import crypto from '../ExpoCrypto.harmony';
import { SealedData } from './SealedData';
import { base64ToUintArray, hexToUintArray, bytesToHex, uint8ArrayToBase64, binaryInputBytes, } from './web-utils';
const api = requireNativeModule('ExpoCryptoAES');
const Base = SharedObject;
class EncryptionKey extends Base {
    size;
    constructor(key) {
        super(key.id);
        this.size = key.size;
    }
    get id() {
        if (!this.__expo_shared_object_id__)
            throw new Error('Key released');
        return this.__expo_shared_object_id__;
    }
    static async generate(size = 256) {
        return new EncryptionKey(await api.generate(size));
    }
    static async import(input, encoding = 'hex') {
        if (typeof input === 'string' && encoding === 'hex' && !/^(?:[0-9a-f]{2})+$/i.test(input))
            throw new TypeError('Invalid hexadecimal key');
        const bytes = typeof input === 'string'
            ? encoding === 'hex'
                ? hexToUintArray(input)
                : base64ToUintArray(input)
            : input;
        return new EncryptionKey(await api.importKey(Array.from(bytes)));
    }
    async bytes() {
        return Uint8Array.from(await api.bytes(this.id));
    }
    async encoded(encoding) {
        const bytes = await this.bytes();
        return encoding === 'hex' ? bytesToHex(bytes) : uint8ArrayToBase64(bytes);
    }
}
function numbers(input) {
    return input ? Array.from(binaryInputBytes(input)) : [];
}
export default {
    EncryptionKey,
    SealedData,
    async encryptAsync(input, key, options = {}) {
        if ((options.tagLength ?? 16) !== 16)
            throw new RangeError('Expected a 16 byte GCM tag');
        const nonce = options.nonce ?? 12;
        const iv = typeof nonce === 'number'
            ? crypto.getRandomValues(new Uint8Array(nonce))
            : binaryInputBytes(nonce);
        const result = await api.encryptAsync(key.id, key.size, Array.from(iv), numbers(options.additionalData), numbers(input), []);
        if (result.length !== numbers(input).length + 16)
            throw new Error('Unexpected AES-GCM output length');
        return SealedData.fromParts(iv, Uint8Array.from(result), 16);
    },
    async decryptAsync(sealed, key, options = {}) {
        const result = await api.decryptAsync(key.id, key.size, numbers(await sealed.iv()), numbers(options.additionalData), numbers(await sealed.ciphertext()), numbers(await sealed.tag()));
        const bytes = Uint8Array.from(result);
        return options.output === 'base64' ? uint8ArrayToBase64(bytes) : bytes;
    },
};
//# sourceMappingURL=ExpoCryptoAES.harmony.js.map