/**
 * WinterCG-compatible pure JS Blob for HarmonyOS where React Native's native Blob
 * does not accept raw Uint8Array / ArrayBuffer parts directly.
 */
export declare class HarmonyBlob implements Blob {
    private readonly _bytes;
    readonly type: string;
    constructor(parts?: BlobPart[], options?: BlobPropertyBag);
    get size(): number;
    get [Symbol.toStringTag](): string;
    /**
     * @internal Returns a cloned view for sibling HarmonyBlob construction.
     */
    readInternalBytes(): Uint8Array<ArrayBuffer>;
    slice(start?: number, end?: number, contentType?: string): Blob;
    text(): Promise<string>;
    bytes(): Promise<Uint8Array<ArrayBuffer>>;
    arrayBuffer(): Promise<ArrayBuffer>;
    stream(): ReadableStream<Uint8Array<ArrayBuffer>>;
}
/**
 * Fallback parser for `File.formData()` on HarmonyOS if React Native's `Response`
 * rejects an `ArrayBuffer` body. Supports `application/x-www-form-urlencoded` and
 * `multipart/form-data`.
 */
export declare function parseHarmonyFormData(bytes: Uint8Array, contentType: string, originalError: unknown): FormData;
//# sourceMappingURL=HarmonyBlob.d.ts.map