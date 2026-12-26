import { randomUUID } from 'expo-crypto';
import { deleteItemAsync, getItemAsync, isAvailableAsync } from 'expo-secure-store';

import { CaseConditionError } from '../registry';

export function verify(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

export async function withTestKey(test: (key: string, sample: string) => Promise<string>) {
  if (!(await isAvailableAsync())) throw new CaseConditionError('当前宿主未提供安全存储。');
  const key = 'expo-demo-' + randomUUID();
  let succeeded = false;
  try {
    const result = await test(key, '中文-42');
    succeeded = true;
    return result;
  } finally {
    if (succeeded) {
      await deleteItemAsync(key);
      const remaining = await getItemAsync(key);
      verify(remaining === null, `测试键清理后未返回 null：实际 ${JSON.stringify(remaining)}`);
    } else {
      try {
        await deleteItemAsync(key);
      } catch {
        // Preserve primary error if cleanup also fails.
      }
    }
  }
}
