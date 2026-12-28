import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify, withTestKey } from '../testKey';

const spec = secureStoreCases['F-05-006'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() =>
        withTestKey(async (key, sample) => {
          const before = store.getItem(key);
          verify(before === null, `未写入空键同步读取应返回 null，实际 ${JSON.stringify(before)}`);
          await store.setItemAsync(key, sample);
          const after = store.getItem(key);
          verify(after === sample, `同步读回值不匹配：期望 "${sample}"，实际 ${JSON.stringify(after)}`);
          return [
            `1. 临时键：${key}`,
            `2. 写入前 getItem(key) => null`,
            `3. 写入 "${sample}" 后 getItem(key) => "${after}"（已清理）`,
          ].join('\n');
        })
      }
    />
  );
}
