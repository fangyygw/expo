import { randomUUID } from 'expo-crypto';
import { deleteItemAsync, isAvailableAsync } from 'expo-secure-store';

import { CaseConditionError } from '../registry';

export function verify(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

export async function withTestKey(test: (key: string, sample: string) => Promise<string>) {
  if (!(await isAvailableAsync())) throw new CaseConditionError('当前宿主未提供安全存储。');
  const key = 'expo-demo-' + randomUUID();
  try {
    return await test(key, '中文-42');
  } finally {
    await deleteItemAsync(key);
  }
}
