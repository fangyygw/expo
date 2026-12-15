import type { SQLiteBindPrimitiveParams, SQLiteBindBlobParams, SQLiteColumnValues } from './NativeStatement';
export declare class HarmonyRemote {
    private readonly token;
    private readonly base;
    private version?;
    private baton;
    private queue;
    private closed;
    private transaction;
    constructor(url: string, token: string);
    get inTransaction(): boolean;
    transactionState(): Promise<boolean>;
    assertOpen(): void;
    private send;
    exec(sql: string): Promise<void>;
    describe(sql: string): Promise<string[]>;
    execute(sql: string, values: SQLiteBindPrimitiveParams, blobs: SQLiteBindBlobParams, array: boolean): Promise<{
        columns: string[];
        rows: (string | number | ArrayBuffer | null)[][];
        lastInsertRowId: number;
        changes: number;
    }>;
    close(): Promise<void>;
}
export declare class RemoteStatement {
    private readonly connection;
    private readonly sql;
    private columns;
    private rows;
    private offset;
    private finalized;
    constructor(connection: HarmonyRemote, sql: string, columns: string[]);
    private ensure;
    run(values: SQLiteBindPrimitiveParams, blobs: SQLiteBindBlobParams, array: boolean): Promise<{
        changes: number;
        lastInsertRowId: number;
        firstRowValues: SQLiteColumnValues;
    }>;
    next(): SQLiteColumnValues | null;
    names(): string[];
    reset(): void;
    finalize(): void;
}
//# sourceMappingURL=HarmonyRemote.d.ts.map