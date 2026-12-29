// Hrana HTTP stream protocol: https://docs.turso.tech/sdk/http/reference
// A remote-only connection never writes to a local SQLite database.
import type {
  SQLiteBindPrimitiveParams,
  SQLiteBindBlobParams,
  SQLiteColumnValues,
} from './NativeStatement';

type Value =
  | { type: 'null' }
  | { type: 'integer' | 'text'; value: string }
  | { type: 'float'; value: number }
  | { type: 'blob'; base64: string };
type Result = {
  cols: { name: string | null }[];
  rows: Value[][];
  last_insert_rowid?: string | null;
  affected_row_count: number;
};
type Reply = {
  baton: string | null;
  results: (
    | { type: 'ok'; response: { type: string; result: Result; is_autocommit?: boolean } }
    | { type: 'error'; error: { message: string; code?: string } }
  )[];
};

function encode(value: SQLiteBindPrimitiveParams[string] | Uint8Array | ArrayBuffer): Value {
  if (value == null) return { type: 'null' };
  if (typeof value === 'string') return { type: 'text', value };
  if (typeof value === 'boolean') return { type: 'integer', value: value ? '1' : '0' };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('Expected a finite SQL number');
    return Number.isSafeInteger(value)
      ? { type: 'integer', value: String(value) }
      : { type: 'float', value };
  }
  const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return { type: 'blob', base64: btoa(binary) };
}

function decode(value: Value) {
  switch (value.type) {
    case 'null':
      return null;
    case 'text':
    case 'float':
      return value.value;
    case 'integer':
      return Number(value.value);
    case 'blob': {
      const binary = atob(value.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes.buffer;
    }
    default:
      throw new Error('Invalid libSQL column type');
  }
}

export class HarmonyRemote {
  private readonly base: string;
  private version?: 2 | 3;
  private baton: string | null = null;
  private queue: Promise<void> = Promise.resolve();
  private closed = false;
  private transaction = false;
  constructor(
    url: string,
    private readonly token: string
  ) {
    const address = new URL(url.replace(/^libsql:\/\//i, 'https://'));
    if (
      address.protocol !== 'https:' ||
      address.username ||
      address.password ||
      address.search ||
      address.hash
    )
      throw new Error(
        'Expected a libsql:// or https:// database URL without credentials or query parameters'
      );
    this.base = address.href.replace(/\/+$/, '');
  }
  get inTransaction() {
    return this.transaction;
  }
  async transactionState() {
    await this.queue;
    this.assertOpen();
    if (this.version === 3) await this.send('get_autocommit');
    return this.transaction;
  }
  assertOpen() {
    if (this.closed) throw new Error('Remote database is closed');
  }
  // The server rotates the baton on every response. Never replay a request
  // after a transport failure: its writes may already have been committed.
  private send(type: string, params: Record<string, unknown> = {}): Promise<Result> {
    this.assertOpen();
    const run = this.queue.then(async () => {
      this.assertOpen();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      let reply: Reply;
      try {
        const auth: Record<string, string> = this.token
          ? { Authorization: 'Bearer ' + this.token }
          : {};
        if (!this.version) {
          // Negotiate before the first statement. Never resend a SQL operation
          // against another endpoint if the original response is ambiguous.
          const probe = await fetch(this.base + '/v3', {
            method: 'GET',
            redirect: 'error',
            signal: controller.signal,
            headers: auth,
          });
          if (probe.ok) this.version = 3;
          else if ([404, 405, 501].includes(probe.status)) this.version = 2;
          else throw new Error('libSQL discovery HTTP ' + probe.status);
        }
        const response = await fetch(this.base + '/v' + this.version + '/pipeline', {
          method: 'POST',
          redirect: 'error',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            ...auth,
          },
          body: JSON.stringify({ baton: this.baton, requests: [{ type, ...params }] }),
        });
        if (!response.ok) throw new Error('libSQL HTTP ' + response.status);
        reply = (await response.json()) as Reply;
        if (
          !Array.isArray(reply.results) ||
          reply.results.length !== 1 ||
          (type !== 'close' && !reply.baton)
        )
          throw new Error('Invalid or expired libSQL stream');
      } catch (error) {
        this.closed = true;
        this.baton = null;
        throw error;
      } finally {
        clearTimeout(timeout);
      }
      this.baton = reply.baton;
      const entry = reply.results[0]!;
      if (entry.type === 'error')
        throw Object.assign(new Error(entry.error.message), { code: entry.error.code });
      if (entry.response.type !== type) throw new Error('Unexpected libSQL response');
      if (type === 'get_autocommit') {
        if (typeof entry.response.is_autocommit !== 'boolean')
          throw new Error('Missing libSQL autocommit state');
        this.transaction = !entry.response.is_autocommit;
      }
      return entry.response.result;
    });
    this.queue = run.then(
      () => {},
      () => {}
    );
    return run;
  }
  async exec(sql: string) {
    await this.send('sequence', { sql });
    const stripped = sql
      .replace(/--[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    const statements = stripped
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    for (const stmt of statements) {
      if (/^BEGIN\b/i.test(stmt)) this.transaction = true;
      else if (/^(?:COMMIT|END|ROLLBACK(?!\s+TO\b))\b/i.test(stmt)) this.transaction = false;
    }
  }
  async describe(sql: string) {
    const result = await this.send('describe', { sql });
    return result.cols.map((c) => c.name ?? '');
  }
  async execute(
    sql: string,
    values: SQLiteBindPrimitiveParams,
    blobs: SQLiteBindBlobParams,
    array: boolean
  ) {
    const bindings = { ...values, ...blobs };
    const keys = Object.keys(bindings);
    const args = array
      ? { args: keys.map((k) => encode(bindings[k]!)) }
      : { named_args: keys.map((name) => ({ name, value: encode(bindings[name]!) })) };
    const result = await this.send('execute', { stmt: { sql, ...args, want_rows: true } });
    return {
      columns: result.cols.map((c) => c.name ?? ''),
      rows: result.rows.map((row) => row.map(decode)),
      lastInsertRowId: Number(result.last_insert_rowid ?? 0),
      changes: result.affected_row_count,
    };
  }
  async close() {
    await this.queue;
    if (this.closed) return;
    try {
      if (this.baton) await this.send('close');
    } finally {
      this.baton = null;
      this.closed = true;
      this.transaction = false;
    }
  }
}

export class RemoteStatement {
  private rows: SQLiteColumnValues[] = [];
  private offset = 0;
  private finalized = false;
  constructor(
    private readonly connection: HarmonyRemote,
    private readonly sql: string,
    private columns: string[]
  ) {}
  private ensure() {
    this.connection.assertOpen();
    if (this.finalized) throw new Error('Statement has been finalized');
  }
  async run(values: SQLiteBindPrimitiveParams, blobs: SQLiteBindBlobParams, array: boolean) {
    this.ensure();
    const result = await this.connection.execute(this.sql, values, blobs, array);
    this.columns = result.columns;
    this.rows = result.rows;
    this.offset = 0;
    return {
      changes: result.changes,
      lastInsertRowId: result.lastInsertRowId,
      firstRowValues: this.next() ?? [],
    };
  }
  next() {
    this.ensure();
    return this.rows[this.offset++] ?? null;
  }
  names() {
    this.ensure();
    return [...this.columns];
  }
  reset() {
    this.ensure();
    this.offset = 0;
  }
  finalize() {
    if (this.finalized) throw new Error('Statement has been finalized');
    this.finalized = true;
    this.rows = [];
  }
}
