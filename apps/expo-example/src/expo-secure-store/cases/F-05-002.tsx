import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify, withTestKey } from '../testKey';

const spec = secureStoreCases['F-05-002'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() =>
        withTestKey(async (key, sample) => {
          await store.setItemAsync(key, sample);
          const actual = await store.getItemAsync(key);
          verify(actual === sample, `异步写入后读回值不匹配：期望 "${sample}"，实际 ${JSON.stringify(actual)}`);
          return [
            `1. 临时键：${key}`,
            `2. setItemAsync(key, "${sample}") 成功`,
            `3. getItemAsync(key) => "${actual}"（与写入样本完全一致，已清理）`,
          ].join('\n');
        })
      }
    />
  );
}
