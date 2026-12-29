import { EventEmitter, SharedObject, requireNativeModule } from 'expo';
import type {
  SQLiteBindBlobParams,
  SQLiteBindPrimitiveParams,
  SQLiteColumnValues,
  SQLiteRunResult,
} from './NativeStatement';
import { HarmonyRemote, RemoteStatement } from './HarmonyRemote';
import type { DatabaseChangeEvent } from './SQLiteDatabase';

type SqliteJsiInvoker = <T>(method: string, args: unknown[]) => T;
type ExpoGlobalWithSqlite = { __sqliteInvoke?: SqliteJsiInvoker };
const paths = requireNativeModule<{
  defaultDatabaseDirectory: string;
  resolvePath(path: string): string;
  ensureDatabasePathExistsAsync(path: string): Promise<void>;
  ensureDatabasePathExistsSync(path: string): void;
  deleteDatabaseSync(path: string): void;
  deleteDatabaseAsync(path: string): Promise<void>;
  importAssetDatabaseAsync(path: string, source: string, overwrite: boolean): Promise<void>;
  __sqliteInvoke?: SqliteJsiInvoker;
}>('ExpoSQLite');
const events = new EventEmitter<{ onDatabaseChange: (change: DatabaseChangeEvent) => void }>();
type Handle = object;
type Options = {
  useNewConnection?: boolean;
  enableChangeListener?: boolean;
  finalizeUnusedStatementsBeforeClosing?: boolean;
  libSQLUrl?: string;
  libSQLAuthToken?: string;
  libSQLRemoteOnly?: boolean;
};
type PoolEntry = { handle: Handle; refs: number };
const pool = new Map<string, PoolEntry>();
const openPaths = new Map<string, number>();
function resolveDeletePath(path: string): string {
  return typeof paths.resolvePath === 'function' ? paths.resolvePath(path) : path;
}
function assertPathNotOpen(resolved: string): void {
  if (resolved !== ':memory:' && (openPaths.get(resolved) ?? 0) > 0) {
    throw new Error(
      `Unable to delete database ${resolved} that is currently open. Close it prior to deletion`
    );
  }
}
function evictClosedPoolEntries(resolved: string): void {
  for (const [key, entry] of pool.entries()) {
    if (entry.refs === 0) {
      try {
        const [entryPath] = JSON.parse(key) as [string, boolean, boolean];
        if (entryPath === resolved) pool.delete(key);
      } catch {
        // ignore malformed keys
      }
    }
  }
}
async function importAssetDatabaseAsync(
  path: string,
  source: string,
  forceOverwrite: boolean
): Promise<void> {
  if (forceOverwrite === true) {
    assertPathNotOpen(resolveDeletePath(path));
  }
  await paths.importAssetDatabaseAsync(path, source, forceOverwrite);
}
async function deleteDatabaseAsync(path: string): Promise<void> {
  const resolved = resolveDeletePath(path);
  assertPathNotOpen(resolved);
  evictClosedPoolEntries(resolved);
  await paths.deleteDatabaseAsync(path);
}
function deleteDatabaseSync(path: string): void {
  const resolved = resolveDeletePath(path);
  assertPathNotOpen(resolved);
  evictClosedPoolEntries(resolved);
  paths.deleteDatabaseSync(path);
}
function getSqliteInvoke(): SqliteJsiInvoker {
  const expoGlobal = (globalThis as { expo?: ExpoGlobalWithSqlite }).expo;
  if (typeof expoGlobal?.__sqliteInvoke === 'function') {
    return expoGlobal.__sqliteInvoke;
  }
  if (typeof paths.__sqliteInvoke === 'function') {
    return paths.__sqliteInvoke;
  }
  throw new Error('ExpoSQLite native JSI binding missing');
}
function call<T = void>(operation: string, ...args: unknown[]): T {
  return getSqliteInvoke()<T>(operation, args);
}
class NativeDatabase extends SharedObject {
  private remote?: HarmonyRemote;
  private entry?: PoolEntry;
  private key?: string;
  private resolvedPath?: string;
  constructor(
    readonly path: string,
    readonly options: Options = {},
    private data?: Uint8Array
  ) {
    super();
  }
  get handle() {
    if (this.remote) throw new Error('This operation requires a local SQLite database');
    if (!this.entry) throw new Error('Database is closed');
    return this.entry.handle;
  }
  initSync() {
    if (this.entry) return;
    if (this.options.libSQLUrl)
      throw new Error('Use openDatabaseAsync with remoteOnly for remote libSQL');
    const path = paths.resolvePath(this.path);
    const watch = !!this.options.enableChangeListener;
    const finalizeUnused = this.options.finalizeUnusedStatementsBeforeClosing !== false;
    if (!this.options.useNewConnection && !this.data && path !== ':memory:') {
      this.key = JSON.stringify([path, watch, finalizeUnused]);
      this.entry = pool.get(this.key);
    }
    if (!this.entry) {
      this.entry = {
        handle: call<Handle>('open', path, this.data ?? null, watch),
        refs: 0,
      };
      this.data = undefined;
      if (this.key) pool.set(this.key, this.entry);
    }
    this.entry.refs++;
    this.resolvedPath = path;
    if (path !== ':memory:') {
      openPaths.set(path, (openPaths.get(path) ?? 0) + 1);
    }
  }
  async initAsync() {
    if (this.options.libSQLUrl) {
      if (!this.options.libSQLRemoteOnly)
        throw new Error(
          'Embedded libSQL replication requires a native replica backend. Set remoteOnly: true to use a remote connection.'
        );
      if (this.data || this.options.enableChangeListener)
        throw new Error(
          'Remote-only connections do not support local snapshots or change listeners'
        );
      this.remote = new HarmonyRemote(this.options.libSQLUrl, this.options.libSQLAuthToken ?? '');
      return;
    }
    this.initSync();
  }
  closeSync() {
    const handle = this.handle;
    const entry = this.entry!;
    if (entry.refs === 1) {
      const finalizeUnused = this.options.finalizeUnusedStatementsBeforeClosing !== false;
      call('close', handle, finalizeUnused);
      if (this.key) pool.delete(this.key);
    }
    entry.refs--;
    if (this.resolvedPath && this.resolvedPath !== ':memory:') {
      const nextCount = (openPaths.get(this.resolvedPath) ?? 1) - 1;
      if (nextCount <= 0) openPaths.delete(this.resolvedPath);
      else openPaths.set(this.resolvedPath, nextCount);
    }
    this.resolvedPath = undefined;
    this.entry = undefined;
  }
  async closeAsync() {
    if (this.remote) return this.remote.close();
    this.closeSync();
  }
  changes() {
    if (!this.options.enableChangeListener) return;
    const changes = call<DatabaseChangeEvent[]>('changes', this.handle);
    for (const change of changes)
      events.emit('onDatabaseChange', {
        ...change,
        databaseFilePath: change.databaseFilePath || this.path,
      });
  }
  execSync(sql: string) {
    try {
      call('exec', this.handle, sql);
    } finally {
      this.changes();
    }
  }
  async execAsync(sql: string) {
    if (this.remote) return this.remote.exec(sql);
    this.execSync(sql);
  }
  isInTransactionSync() {
    return call<boolean>('transaction', this.handle);
  }
  async isInTransactionAsync() {
    if (this.remote) {
      return this.remote.transactionState();
    }
    return this.isInTransactionSync();
  }
  serializeSync(name: string) {
    return new Uint8Array(call<ArrayBuffer>('serialize', this.handle, name));
  }
  async serializeAsync(name: string) {
    return this.serializeSync(name);
  }
  prepareSync(stmt: NativeStatement, sql: string) {
    stmt.handle = call<Handle>('prepare', this.handle, sql);
    stmt.database = this;
    return stmt;
  }
  async prepareAsync(stmt: NativeStatement, sql: string) {
    if (this.remote) {
      stmt.remote = new RemoteStatement(this.remote, sql, await this.remote.describe(sql));
      stmt.database = this;
      return stmt;
    }
    return this.prepareSync(stmt, sql);
  }
  createSessionSync(session: NativeSession, name: string) {
    session.handle = call<Handle>('session', this.handle, name);
    return session;
  }
  async createSessionAsync(session: NativeSession, name: string) {
    return this.createSessionSync(session, name);
  }
  loadExtensionSync(libPath: string, entryPoint?: string) {
    call('loadExtension', this.handle, libPath, entryPoint ?? null);
  }
  async loadExtensionAsync(libPath: string, entryPoint?: string) {
    this.loadExtensionSync(libPath, entryPoint);
  }
}

class NativeStatement extends SharedObject {
  remote?: RemoteStatement;
  handle?: Handle;
  database?: NativeDatabase;
  runSync(
    db: NativeDatabase,
    values: SQLiteBindPrimitiveParams,
    blobs: SQLiteBindBlobParams,
    array: boolean
  ) {
    try {
      return call<SQLiteRunResult & { firstRowValues: SQLiteColumnValues }>(
        'run',
        db.handle,
        this.handle,
        values,
        blobs,
        array
      );
    } finally {
      db.changes();
    }
  }
  async runAsync(...args: Parameters<NativeStatement['runSync']>) {
    if (this.remote) return this.remote.run(args[1], args[2], args[3]);
    return this.runSync(...args);
  }
  stepSync(db: NativeDatabase) {
    try {
      return call<SQLiteColumnValues | null>('next', db.handle, this.handle);
    } finally {
      db.changes();
    }
  }
  async stepAsync(db: NativeDatabase) {
    if (this.remote) return this.remote.next();
    return this.stepSync(db);
  }
  getAllSync(db: NativeDatabase) {
    try {
      return call<SQLiteColumnValues[]>('all', db.handle, this.handle);
    } finally {
      db.changes();
    }
  }
  async getAllAsync(db: NativeDatabase) {
    if (this.remote) {
      const rows: SQLiteColumnValues[] = [];
      let row;
      while ((row = this.remote.next()) !== null) rows.push(row);
      return rows;
    }
    return this.getAllSync(db);
  }
  getColumnNamesSync() {
    if (!this.database) {
      throw new Error('Statement has no associated database');
    }
    return call<string[]>('columns', this.database.handle, this.handle);
  }
  async getColumnNamesAsync() {
    if (this.remote) return this.remote.names();
    return this.getColumnNamesSync();
  }
  resetSync(db: NativeDatabase) {
    call('reset', db.handle, this.handle);
  }
  async resetAsync(db: NativeDatabase) {
    if (this.remote) return this.remote.reset();
    this.resetSync(db);
  }
  finalizeSync(db: NativeDatabase) {
    call('finalize', db.handle, this.handle);
    this.handle = undefined;
  }
  async finalizeAsync(db: NativeDatabase) {
    if (this.remote) return this.remote.finalize();
    this.finalizeSync(db);
  }
}

class NativeSession extends SharedObject {
  handle?: Handle;
  attachSync(db: NativeDatabase, table: string | null) {
    call('session.attach', db.handle, this.handle, table);
  }
  async attachAsync(db: NativeDatabase, table: string | null) {
    this.attachSync(db, table);
  }
  enableSync(db: NativeDatabase, enabled: boolean) {
    call('session.enable', db.handle, this.handle, enabled);
  }
  async enableAsync(db: NativeDatabase, enabled: boolean) {
    this.enableSync(db, enabled);
  }
  closeSync(db: NativeDatabase) {
    call('session.close', db.handle, this.handle);
    this.handle = undefined;
  }
  async closeAsync(db: NativeDatabase) {
    this.closeSync(db);
  }
  createChangesetSync(db: NativeDatabase) {
    return call<ArrayBuffer>('session.changeset', db.handle, this.handle);
  }
  async createChangesetAsync(db: NativeDatabase) {
    return this.createChangesetSync(db);
  }
  createInvertedChangesetSync(db: NativeDatabase) {
    return this.invertChangesetSync(db, this.createChangesetSync(db));
  }
  async createInvertedChangesetAsync(db: NativeDatabase) {
    return this.createInvertedChangesetSync(db);
  }
  applyChangesetSync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer) {
    try {
      call('session.apply', db.handle, this.handle, changes);
    } finally {
      db.changes();
    }
  }
  async applyChangesetAsync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer) {
    this.applyChangesetSync(db, changes);
  }
  invertChangesetSync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer) {
    return call<ArrayBuffer>('session.invert', db.handle, this.handle, changes);
  }
  async invertChangesetAsync(db: NativeDatabase, changes: Uint8Array | ArrayBuffer) {
    return this.invertChangesetSync(db, changes);
  }
}
function backupDatabaseSync(to: NativeDatabase, name: string, from: NativeDatabase, src: string) {
  call('backup', to.handle, name, from.handle, src);
}
export default {
  NativeDatabase,
  NativeStatement,
  NativeSession,
  defaultDatabaseDirectory: paths.defaultDatabaseDirectory,
  bundledExtensions: {},
  ensureDatabasePathExistsAsync: paths.ensureDatabasePathExistsAsync,
  ensureDatabasePathExistsSync: paths.ensureDatabasePathExistsSync,
  importAssetDatabaseAsync,
  deleteDatabaseAsync,
  deleteDatabaseSync,
  addListener: (
    name: 'onDatabaseChange',
    listener: (event: DatabaseChangeEvent) => void
  ): { remove(): void } => events.addListener(name, listener),
  backupDatabaseSync,
  async backupDatabaseAsync(...args: Parameters<typeof backupDatabaseSync>) {
    backupDatabaseSync(...args);
  },
};
