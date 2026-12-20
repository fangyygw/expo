import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify, withTestKey } from '../testKey';

const spec = secureStoreCases['F-01-001'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() =>
        withTestKey(async (key, sample) => {
          await store.setItemAsync(key, sample);
          const syncVal = store.getItem(key);
          verify(syncVal === sample, `同步读回值不匹配：期望 "${sample}"，实际 ${JSON.stringify(syncVal)}`);

          await store.setItemAsync(key, '');
          const emptyVal = await store.getItemAsync(key);
          verify(emptyVal === '', `覆盖空字符串后读回异常：期望 ""，实际 ${JSON.stringify(emptyVal)}`);

          await store.deleteItemAsync(key);
          const afterDelete = await store.getItemAsync(key);
          verify(afterDelete === null, `删除后未返回 null：实际 ${JSON.stringify(afterDelete)}`);

          return [
            `1. 临时键：${key}`,
            `2. setItemAsync("${sample}") -> getItem() === "${syncVal}"`,
            `3. 覆盖写入 "" -> getItemAsync() === ${JSON.stringify(emptyVal)}`,
            `4. deleteItemAsync() -> getItemAsync() === null（已清理）`,
          ].join('\n');
        })
      }
    />
  );
}
