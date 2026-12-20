import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify, withTestKey } from '../testKey';

const spec = secureStoreCases['F-12-004'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() =>
        withTestKey(async (key, sample) => {
          await store.setItemAsync(key, sample);
          const before = await store.getItemAsync(key);
          verify(before === sample, `删除前未读到样本：实际 ${JSON.stringify(before)}`);

          await store.deleteItemAsync(key);
          const after = await store.getItemAsync(key);
          verify(after === null, `删除后未返回 null：实际 ${JSON.stringify(after)}`);

          await store.deleteItemAsync(key);

          return [
            `1. 临时键：${key}`,
            `2. 删除前 getItemAsync(key) => "${before}"`,
            `3. 首次 deleteItemAsync(key) 后 getItemAsync(key) => null`,
            `4. 重复 deleteItemAsync(key) 幂等成功，无抛错`,
          ].join('\n');
        })
      }
    />
  );
}
