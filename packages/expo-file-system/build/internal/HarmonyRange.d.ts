export type Checkpoint = {
    id: string;
    offset: number;
    resource?: string;
    validator?: string;
    total?: number;
};
export declare const chunkSize: number;
export declare function parseCheckpoint(data: string): Checkpoint;
export declare function rangeHeaders(headers: Record<string, string>, checkpoint: Checkpoint): {
    'If-Range'?: string | undefined;
    'Accept-Encoding': string;
    Range: string;
};
export declare function inspectRange(status: number, headers: Record<string, string>, length: number, checkpoint: Checkpoint): {
    append: boolean;
    total: number;
    complete: boolean;
    validator: string | undefined;
};
//# sourceMappingURL=HarmonyRange.d.ts.map