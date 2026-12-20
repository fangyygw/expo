import { randomUUID } from 'expo-crypto';
import * as store from 'expo-secure-store';
import { CaseConditionError } from '../../registry';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify } from '../testKey';

const spec = secureStoreCases['F-02-001'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={async () => {
        if (!(await store.isAvailableAsync())) {
          throw new CaseConditionError('当前宿主未提供安全存储能力。');
        }

        const expectedConstants: [string, number, number][] = [
          ['AFTER_FIRST_UNLOCK', store.AFTER_FIRST_UNLOCK, 0],
          ['AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY', store.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY, 1],
          ['ALWAYS', store.ALWAYS, 2],
          ['WHEN_PASSCODE_SET_THIS_DEVICE_ONLY', store.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY, 3],
          ['ALWAYS_THIS_DEVICE_ONLY', store.ALWAYS_THIS_DEVICE_ONLY, 4],
          ['WHEN_UNLOCKED', store.WHEN_UNLOCKED, 5],
          ['WHEN_UNLOCKED_THIS_DEVICE_ONLY', store.WHEN_UNLOCKED_THIS_DEVICE_ONLY, 6],
        ];

        for (const [name, actual, expected] of expectedConstants) {
          verify(
            actual === expected,
            `常量 ${name} 异常：期望 ${expected}，实际 ${String(actual)}`
          );
        }

        const key = 'expo-svc-' + randomUUID();
        const optsA: store.SecureStoreOptions = {
          keychainService: 'demo.service.alpha',
          keychainAccessible: store.AFTER_FIRST_UNLOCK,
        };
        const optsB: store.SecureStoreOptions = {
          keychainService: 'demo.service.beta',
          keychainAccessible: store.WHEN_UNLOCKED,
        };

        try {
          await store.setItemAsync(key, 'val-alpha', optsA);
          await store.setItemAsync(key, 'val-beta', optsB);

          const valA = await store.getItemAsync(key, optsA);
          const valB = await store.getItemAsync(key, optsB);
          const valDefault = await store.getItemAsync(key);

          verify(valA === 'val-alpha', `alpha 读取不匹配：${String(valA)}`);
          verify(valB === 'val-beta', `beta 读取不匹配：${String(valB)}`);
          verify(valDefault === null, `默认命名空间应为 null，实际 ${String(valDefault)}`);

          await store.deleteItemAsync(key, optsA);
          const valAAfter = await store.getItemAsync(key, optsA);
          const valBAfter = await store.getItemAsync(key, optsB);
          verify(valAAfter === null, '删除 alpha 后应返回 null');
          verify(valBAfter === 'val-beta', '删除 alpha 不应影响 beta 命名空间');

          return [
            `1. 7 个 KeychainAccessibilityConstant 全部核对通过（0~6）`,
            `2. 写入同 key=${key} 到 alpha(AFTER_FIRST_UNLOCK) 与 beta(WHEN_UNLOCKED)`,
            `3. 读取校验：alpha="${valA}", beta="${valB}", default=null`,
            `4. 删除 alpha 后：alpha=null, beta="${valBAfter}"（隔离性通过）`,
          ].join('\n');
        } finally {
          await store.deleteItemAsync(key, optsA);
          await store.deleteItemAsync(key, optsB);
        }
      }}
    />
  );
}
