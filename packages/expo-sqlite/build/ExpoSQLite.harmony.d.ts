import type { SQLiteBindBlobParams, SQLiteBindPrimitiveParams, SQLiteColumnValues, SQLiteRunResult } from './NativeStatement';
import { RemoteStatement } from './HarmonyRemote';
import type { DatabaseChangeEvent } from './SQLiteDatabase';
type Handle = object;
type Options = {
    useNewConnection?: boolean;
    enableChangeListener?: boolean;
    libSQLUrl?: string;
    libSQLAuthToken?: string;
    libSQLRemoteOnly?: boolean;
};
declare class NativeDatabase {
    readonly path: string;
    readonly options: Options;
    private data?;
    private remote?;
    private entry?;
    private key?;
    constructor(path: string, options?: Options, data?: Uint8Array | undefined);
    get handle(): object;
    initSync(): void;
    initAsync(): Promise<void>;
    closeSync(): void;
    closeAsync(): Promise<void>;
    changes(): void;
    execSync(sql: string): void;
    execAsync(sql: string): Promise<void>;
    isInTransactionSync(): boolean;
    isInTransactionAsync(): Promise<boolean>;
    serializeSync(name: string): Uint8Array<ArrayBuffer>;
    serializeAsync(name: string): Promise<Uint8Array<ArrayBuffer>>;
    prepareSync(stmt: NativeStatement, sql: string): NativeStatement;
    prepareAsync(stmt: NativeStatement, sql: string): Promise<NativeStatement>;
    createSessionSync(session: NativeSession, name: string): NativeSession;
    createSessionAsync(session: NativeSession, name: string): Promise<NativeSession>;
    loadExtensionSync(): void;
    loadExtensionAsync(): Promise<void>;
}
declare class NativeStatement {
    remote?: RemoteStatement;
    handle?: Handle;
    database?: NativeDatabase;
    runSync(db: NativeDatabase, values: SQLiteBindPrimitiveParams, blobs: SQLiteBindBlobParams, array: boolean): SQLiteRunResult & {
        firstRowValues: SQLiteColumnValues;
    };
    runAsync(...args: Parameters<NativeStatement['runSync']>): Promise<SQLiteRunResult & {
        firstRowValues: SQLiteColumnValues;
    }>;
    stepSync(db: NativeDatabase): SQLiteColumnValues | null;
    stepAsync(db: NativeDatabase): Promise<SQLiteColumnValues | null>;
    getAllSync(db: NativeDatabase): SQLiteColumnValues[];
    getAllAsync(db: NativeDatabase): Promise<SQLiteColumnValues[]>;
    getColumnNamesSync(): string[];
    getColumnNamesAsync(): Promise<string[]>;
    resetSync(db: NativeDatabase): void;
    resetAsync(db: NativeDatabase): Promise<void>;
    finalizeSync(db: NativeDatabase): void;
    finalizeAsync(db: NativeDatabase): Promise<void>;
}
declare class NativeSession {
    handle?: Handle;
    attachSync(db: NativeDatabase, table: string | null): void;
    attachAsync(db: NativeDatabase, table: string | null): Promise<void>;
    enableSync(db: NativeDatabase, enabled: boolean): void;
    enableAsync(db: NativeDatabase, enabled: boolean): Promise<void>;
    closeSync(db: NativeDatabase): void;
    closeAsync(db: NativeDatabase): Promise<void>;
    createChangesetSync(db: NativeDatabase): ArrayBuffer;
    createChangesetAsync(db: NativeDatabase): Promise<ArrayBuffer>;
    createInvertedChangesetSync(db: NativeDatabase): ArrayBuffer;
    createInvertedChangesetAsync(db: NativeDatabase): Promise<ArrayBuffer>;
    applyChangesetSync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer): void;
    applyChangesetAsync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer): Promise<void>;
    invertChangesetSync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer): ArrayBuffer;
    invertChangesetAsync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer): Promise<ArrayBuffer>;
}
declare function backupDatabaseSync(to: NativeDatabase, name: string, from: NativeDatabase, src: string): void;
declare const _default: {
    NativeDatabase: typeof NativeDatabase;
    NativeStatement: typeof NativeStatement;
    NativeSession: typeof NativeSession;
    defaultDatabaseDirectory: string;
    bundledExtensions: {};
    ensureDatabasePathExistsAsync: (path: string) => Promise<void>;
    ensureDatabasePathExistsSync: (path: string) => void;
    importAssetDatabaseAsync: (path: string, source: string, overwrite: boolean) => Promise<void>;
    deleteDatabaseAsync: (path: string) => Promise<void>;
    deleteDatabaseSync: (path: string) => void;
    addListener: (name: "onDatabaseChange", listener: (event: DatabaseChangeEvent) => void) => {
        remove(): void;
    };
    backupDatabaseSync: typeof backupDatabaseSync;
    backupDatabaseAsync(to: NativeDatabase, name: string, from: NativeDatabase, src: string): Promise<void>;
};
export default _default;
//# sourceMappingURL=ExpoSQLite.harmony.d.ts.map