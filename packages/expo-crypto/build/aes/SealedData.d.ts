import type { AESSealedDataConfig, BinaryInput, GCMTagByteLength } from './aes.types';
export declare class SealedData {
    private bytes;
    private config;
    private constructor();
    static fromCombined(combined: BinaryInput, config?: AESSealedDataConfig): SealedData;
    static fromParts(iv: BinaryInput, ciphertext: BinaryInput, tag?: BinaryInput | GCMTagByteLength): SealedData;
    get ivSize(): number;
    get tagSize(): GCMTagByteLength;
    get combinedSize(): number;
    iv(encoding?: 'bytes' | 'base64'): Promise<Uint8Array | string>;
    tag(encoding?: 'bytes' | 'base64'): Promise<Uint8Array | string>;
    combined(encoding?: 'bytes' | 'base64'): Promise<Uint8Array | string>;
    ciphertext(options?: {
        includeTag?: boolean;
        encoding?: 'bytes' | 'base64';
    }): Promise<Uint8Array | string>;
}
//# sourceMappingURL=SealedData.d.ts.map