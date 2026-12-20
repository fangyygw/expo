type Part = string | ArrayBuffer | ArrayBufferView | Blob;
export declare class Blob {
    readonly type: string;
    private data;
    constructor(parts?: Iterable<Part>, options?: BlobPropertyBag);
    get size(): number;
    get [Symbol.toStringTag](): string;
    toString(): string;
    slice(start?: number, end?: number, contentType?: string): Blob;
    bytes(): Promise<Uint8Array<ArrayBuffer>>;
    arrayBuffer(): Promise<ArrayBuffer>;
    text(): Promise<string>;
    stream(): ReadableStream<Uint8Array<ArrayBuffer>>;
}
export {};
//# sourceMappingURL=ExpoBlob.harmony.d.ts.map