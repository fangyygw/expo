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
          const specialSample = `${sample}🔐"a\\b"`;
          await store.setItemAsync(key, specialSample);
          const syncVal = store.getItem(key);
          verify(
            syncVal === specialSample,
            `同步读回值不匹配：期望 ${JSON.stringify(specialSample)}，实际 ${JSON.stringify(syncVal)}`
          );

          const syncOverwritten = `${sample}-sync`;
          store.setItem(key, syncOverwritten);
          const afterSyncOverwrite = await store.getItemAsync(key);
          verify(
            afterSyncOverwrite === syncOverwritten,
            `同步覆盖写后读回不匹配：期望 ${JSON.stringify(syncOverwritten)}，实际 ${JSON.stringify(afterSyncOverwrite)}`
          );

          await store.setItemAsync(key, '');
          const emptyVal = await store.getItemAsync(key);
          verify(emptyVal === '', `覆盖空字符串后读回异常：期望 ""，实际 ${JSON.stringify(emptyVal)}`);

          await store.deleteItemAsync(key);
          const afterDelete = await store.getItemAsync(key);
          verify(afterDelete === null, `删除后未返回 null：实际 ${JSON.stringify(afterDelete)}`);

          return [
            `1. 临时键：${key}`,
            `2. setItemAsync(${JSON.stringify(specialSample)}) -> getItem() 一致（含中文/emoji/引号/反斜杠）`,
            `3. setItem(${JSON.stringify(syncOverwritten)}) -> getItemAsync() === ${JSON.stringify(afterSyncOverwrite)}`,
            `4. 覆盖写入 "" -> getItemAsync() === ${JSON.stringify(emptyVal)}`,
            `5. deleteItemAsync() -> getItemAsync() === null（已清理）`,
          ].join('\n');
        })
      }
    />
  );
}
