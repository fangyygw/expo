import * as SQLite from 'expo-sqlite';
import { SQLiteStorage } from 'expo-sqlite/kv-store';

import { assertResult } from '../validation/publicTypes';

export function temporaryName() {
  return 'expo-example-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.db';
}

export async function expectRejection(action: () => Promise<unknown>) {
  try {
    await action();
  } catch {
    return;
  }
  throw new Error('该非法操作没有被拒绝。');
}

export async function withDatabase(run: (db: SQLite.SQLiteDatabase) => Promise<string>) {
  const db = await SQLite.openDatabaseAsync(':memory:', { useNewConnection: true });
  try {
    await db.execAsync("CREATE TABLE sample (id INTEGER PRIMARY KEY, label TEXT); INSERT INTO sample VALUES (1, '示例')");
    return await run(db);
  } finally {
    await db.closeAsync();
  }
}

export async function withKeyValueStore(run: (store: SQLiteStorage) => Promise<string>) {
  const name = temporaryName();
  const store = new SQLiteStorage(name);
  try {
    return await run(store);
  } finally {
    await store.closeAsync();
    try {
      await SQLite.deleteDatabaseAsync(name);
    } catch {
      // ignore if lazy storage database was never opened
    }
  }
}
