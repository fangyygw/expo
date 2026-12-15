import { NativeModule } from 'expo';
import { SealedData } from './SealedData';
import type { AESDecryptOptions, AESEncryptOptions, BinaryInput } from './aes.types';
import { AESKeySize } from './aes.types';
declare class EncryptionKey {
    key: CryptoKey;
    keySize: AESKeySize;
    private constructor();
    static generate(size?: AESKeySize): Promise<EncryptionKey>;
    static import(input: Uint8Array | string, encoding?: 'hex' | 'base64'): Promise<EncryptionKey>;
    bytes(): Promise<Uint8Array>;
    encoded(encoding: 'hex' | 'base64'): Promise<string>;
    get size(): AESKeySize;
}
type NativeEncryptOptions = Omit<AESEncryptOptions, 'nonce'> & {
    nonce?: number | Uint8Array | undefined;
};
declare class AesCryptoModule extends NativeModule {
    EncryptionKey: typeof EncryptionKey;
    SealedData: typeof SealedData;
    encryptAsync(plaintext: BinaryInput, key: EncryptionKey, options?: NativeEncryptOptions): Promise<SealedData>;
    decryptAsync(sealedData: SealedData, key: EncryptionKey, options?: AESDecryptOptions): Promise<string | Uint8Array>;
}
declare const _default: typeof AesCryptoModule;
export default _default;
//# sourceMappingURL=ExpoCryptoAES.web.d.ts.map