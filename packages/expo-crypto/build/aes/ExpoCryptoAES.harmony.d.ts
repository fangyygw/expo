import { SealedData } from './SealedData';
import type { AESKeySize, BinaryInput, AESDecryptOptions, GCMTagByteLength } from './aes.types';
declare const Base: new (id: number) => {
    release(): void;
    __expo_shared_object_id__?: number;
};
declare class EncryptionKey extends Base {
    readonly size: AESKeySize;
    private constructor();
    get id(): number;
    static generate(size?: AESKeySize): Promise<EncryptionKey>;
    static import(input: Uint8Array | string, encoding?: 'base64' | 'hex'): Promise<EncryptionKey>;
    bytes(): Promise<Uint8Array<ArrayBuffer>>;
    encoded(encoding: 'base64' | 'hex'): Promise<string>;
}
declare const _default: {
    EncryptionKey: typeof EncryptionKey;
    SealedData: typeof SealedData;
    encryptAsync(input: BinaryInput, key: EncryptionKey, options?: {
        nonce?: number | BinaryInput;
        tagLength?: GCMTagByteLength;
        additionalData?: BinaryInput;
    }): Promise<SealedData>;
    decryptAsync(sealed: SealedData, key: EncryptionKey, options?: AESDecryptOptions): Promise<string | Uint8Array<ArrayBuffer>>;
};
export default _default;
//# sourceMappingURL=ExpoCryptoAES.harmony.d.ts.map