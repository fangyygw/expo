import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify, withTestKey } from '../testKey';

const spec = secureStoreCases['F-05-003'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() =>
        withTestKey(async (key, sample) => {
          const before = await store.getItemAsync(key);
          verify(before === null, `未写入的空键应返回 null，实际 ${JSON.stringify(before)}`);
          await store.setItemAsync(key, sample);
          const after = await store.getItemAsync(key);
          verify(after === sample, `异步读回值不匹配：期望 "${sample}"，实际 ${JSON.stringify(after)}`);
          return [
            `1. 临时键：${key}`,
            `2. 写入前 getItemAsync(key) => null`,
            `3. 写入 "${sample}" 后 getItemAsync(key) => "${after}"（已清理）`,
          ].join('\n');
        })
      }
    />
  );
}
