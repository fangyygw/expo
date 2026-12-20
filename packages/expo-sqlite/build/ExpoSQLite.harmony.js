import { EventEmitter, requireNativeModule } from 'expo';
import { TurboModuleRegistry } from 'react-native';
import { HarmonyRemote, RemoteStatement } from './HarmonyRemote';
const native = TurboModuleRegistry.getEnforcing('ExpoModulesCore');
const paths = requireNativeModule('ExpoSQLite');
const events = new EventEmitter();
const pool = new Map();
const buffer = (value) => value instanceof ArrayBuffer ? value : value.slice().buffer;
function call(operation, ...args) {
    return native.sqlite(operation, args);
}
class NativeDatabase {
    path;
    options;
    data;
    remote;
    entry;
    key;
    constructor(path, options = {}, data) {
        this.path = path;
        this.options = options;
        this.data = data;
    }
    get handle() {
        if (this.remote)
            throw new Error('This operation requires a local SQLite database');
        if (!this.entry)
            throw new Error('Database is closed');
        return this.entry.handle;
    }
    initSync() {
        if (this.entry)
            return;
        if (this.options.libSQLUrl)
            throw new Error('Use openDatabaseAsync with remoteOnly for remote libSQL');
        const path = paths.resolvePath(this.path);
        const watch = !!this.options.enableChangeListener;
        if (!this.options.useNewConnection && !this.data && path !== ':memory:') {
            this.key = JSON.stringify([path, watch]);
            this.entry = pool.get(this.key);
        }
        if (!this.entry) {
            this.entry = {
                handle: call('open', path, this.data ? buffer(this.data) : null, watch),
                refs: 0,
            };
            this.data = undefined;
            if (this.key)
                pool.set(this.key, this.entry);
        }
        this.entry.refs++;
    }
    async initAsync() {
        if (this.options.libSQLUrl) {
            if (!this.options.libSQLRemoteOnly)
                throw new Error('Embedded libSQL replication requires a native replica backend. Set remoteOnly: true to use a remote connection.');
            if (this.data || this.options.enableChangeListener)
                throw new Error('Remote-only connections do not support local snapshots or change listeners');
            this.remote = new HarmonyRemote(this.options.libSQLUrl, this.options.libSQLAuthToken ?? '');
            return;
        }
        this.initSync();
    }
    closeSync() {
        const handle = this.handle;
        if (--this.entry.refs === 0) {
            if (this.key)
                pool.delete(this.key);
            call('close', handle);
        }
        this.entry = undefined;
    }
    async closeAsync() {
        if (this.remote)
            return this.remote.close();
        this.closeSync();
    }
    changes() {
        if (!this.options.enableChangeListener)
            return;
        const changes = call('changes', this.handle);
        for (const change of changes)
            events.emit('onDatabaseChange', { ...change, databaseFilePath: this.path });
    }
    execSync(sql) {
        try {
            call('exec', this.handle, sql);
        }
        finally {
            this.changes();
        }
    }
    async execAsync(sql) {
        if (this.remote)
            return this.remote.exec(sql);
        this.execSync(sql);
    }
    isInTransactionSync() {
        return call('transaction', this.handle);
    }
    async isInTransactionAsync() {
        if (this.remote) {
            return this.remote.transactionState();
        }
        return this.isInTransactionSync();
    }
    serializeSync(name) {
        return new Uint8Array(call('serialize', this.handle, name));
    }
    async serializeAsync(name) {
        return this.serializeSync(name);
    }
    prepareSync(stmt, sql) {
        stmt.handle = call('prepare', this.handle, sql);
        stmt.database = this;
        return stmt;
    }
    async prepareAsync(stmt, sql) {
        if (this.remote) {
            stmt.remote = new RemoteStatement(this.remote, sql, await this.remote.describe(sql));
            stmt.database = this;
            return stmt;
        }
        return this.prepareSync(stmt, sql);
    }
    createSessionSync(session, name) {
        session.handle = call('session', this.handle, name);
        return session;
    }
    async createSessionAsync(session, name) {
        return this.createSessionSync(session, name);
    }
    loadExtensionSync() {
        throw new Error('Native SQLite extensions are disabled');
    }
    async loadExtensionAsync() {
        this.loadExtensionSync();
    }
}
class NativeStatement {
    remote;
    handle;
    database;
    runSync(db, values, blobs, array) {
        const buffers = Object.fromEntries(Object.entries(blobs).map(([key, value]) => [key, buffer(value)]));
        try {
            return call('run', db.handle, this.handle, values, buffers, array);
        }
        finally {
            db.changes();
        }
    }
    async runAsync(...args) {
        if (this.remote)
            return this.remote.run(args[1], args[2], args[3]);
        return this.runSync(...args);
    }
    stepSync(db) {
        return call('next', db.handle, this.handle);
    }
    async stepAsync(db) {
        if (this.remote)
            return this.remote.next();
        return this.stepSync(db);
    }
    getAllSync(db) {
        const rows = [];
        let row;
        while ((row = this.stepSync(db)) !== null)
            rows.push(row);
        return rows;
    }
    async getAllAsync(db) {
        if (this.remote) {
            const rows = [];
            let row;
            while ((row = this.remote.next()) !== null)
                rows.push(row);
            return rows;
        }
        return this.getAllSync(db);
    }
    getColumnNamesSync() {
        return call('columns', this.database.handle, this.handle);
    }
    async getColumnNamesAsync() {
        if (this.remote)
            return this.remote.names();
        return this.getColumnNamesSync();
    }
    resetSync(db) {
        call('reset', db.handle, this.handle);
    }
    async resetAsync(db) {
        if (this.remote)
            return this.remote.reset();
        this.resetSync(db);
    }
    finalizeSync(db) {
        call('finalize', db.handle, this.handle);
        this.handle = undefined;
    }
    async finalizeAsync(db) {
        if (this.remote)
            return this.remote.finalize();
        this.finalizeSync(db);
    }
}
class NativeSession {
    handle;
    attachSync(db, table) {
        call('session.attach', db.handle, this.handle, table);
    }
    async attachAsync(db, table) {
        this.attachSync(db, table);
    }
    enableSync(db, enabled) {
        call('session.enable', db.handle, this.handle, enabled);
    }
    async enableAsync(db, enabled) {
        this.enableSync(db, enabled);
    }
    closeSync(db) {
        call('session.close', db.handle, this.handle);
        this.handle = undefined;
    }
    async closeAsync(db) {
        this.closeSync(db);
    }
    createChangesetSync(db) {
        return call('session.changeset', db.handle, this.handle);
    }
    async createChangesetAsync(db) {
        return this.createChangesetSync(db);
    }
    createInvertedChangesetSync(db) {
        return this.invertChangesetSync(db, this.createChangesetSync(db));
    }
    async createInvertedChangesetAsync(db) {
        return this.createInvertedChangesetSync(db);
    }
    applyChangesetSync(db, changes) {
        try {
            call('session.apply', db.handle, this.handle, buffer(changes));
        }
        finally {
            db.changes();
        }
    }
    async applyChangesetAsync(db, changes) {
        this.applyChangesetSync(db, changes);
    }
    invertChangesetSync(db, changes) {
        return call('session.invert', db.handle, this.handle, buffer(changes));
    }
    async invertChangesetAsync(db, changes) {
        return this.invertChangesetSync(db, changes);
    }
}
function backupDatabaseSync(to, name, from, src) {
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
    importAssetDatabaseAsync: paths.importAssetDatabaseAsync,
    deleteDatabaseAsync: paths.deleteDatabaseAsync,
    deleteDatabaseSync: paths.deleteDatabaseSync,
    addListener: (name, listener) => events.addListener(name, listener),
    backupDatabaseSync,
    async backupDatabaseAsync(...args) {
        backupDatabaseSync(...args);
    },
};
//# sourceMappingURL=ExpoSQLite.harmony.js.map