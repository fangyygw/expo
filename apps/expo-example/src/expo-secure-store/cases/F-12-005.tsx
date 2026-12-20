import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify, withTestKey } from '../testKey';

const spec = secureStoreCases['F-12-005'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() =>
        withTestKey(async (key, sample) => {
          store.setItem(key, sample);
          const actual = await store.getItemAsync(key);
          verify(actual === sample, `同步写入后异步读回值不匹配：期望 "${sample}"，实际 ${JSON.stringify(actual)}`);
          return [
            `1. 临时键：${key}`,
            `2. setItem(key, "${sample}") 同步写入完成`,
            `3. getItemAsync(key) => "${actual}"（完全匹配，已清理）`,
          ].join('\n');
        })
      }
    />
  );
}
