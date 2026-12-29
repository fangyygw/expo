import { randomUUID } from 'expo-crypto';
import * as store from 'expo-secure-store';
import { Platform } from 'react-native';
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

        const supportsAccessibility = Platform.OS !== 'android';
        for (const [name, actual, expected] of supportsAccessibility ? expectedConstants : []) {
          verify(
            actual === expected,
            `常量 ${name} 异常：期望 ${expected}，实际 ${String(actual)}`
          );
        }

        const key = 'expo-svc-' + randomUUID();
        const optsA: store.SecureStoreOptions = {
          keychainService: 'demo.service.alpha',
          ...(supportsAccessibility && { keychainAccessible: store.AFTER_FIRST_UNLOCK }),
        };
        const optsB: store.SecureStoreOptions = {
          keychainService: 'demo.service.beta',
          ...(supportsAccessibility && { keychainAccessible: store.WHEN_UNLOCKED }),
        };

        let succeeded = false;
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

          await store.deleteItemAsync(key, optsB);
          const valBAfterDelete = await store.getItemAsync(key, optsB);
          verify(valBAfterDelete === null, '删除 beta 后应返回 null');

          const accessibilityNotes: string[] = [];
          if (supportsAccessibility) {
            for (const [name, constantVal] of expectedConstants) {
              const modeKey = `${key}-${constantVal}`;
              const modeOpts: store.SecureStoreOptions = {
                keychainService: 'demo.service.modes',
                keychainAccessible: constantVal,
              };
              try {
                await store.setItemAsync(modeKey, `mode-${constantVal}`, modeOpts);
                const modeVal = await store.getItemAsync(modeKey, modeOpts);
                verify(
                  modeVal === `mode-${constantVal}`,
                  `访问级别 ${name} 读回不匹配：${String(modeVal)}`
                );
                accessibilityNotes.push(`${name}=OK`);
              } catch (err) {
                const code =
                  err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
                    ? err.code
                    : '';
                if (
                  constantVal === store.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY &&
                  code === 'ERR_SECURESTORE_STATUS_MISMATCH'
                ) {
                  accessibilityNotes.push(`${name}=STATUS_MISMATCH(设备未设锁屏密码)`);
                } else {
                  throw err;
                }
              } finally {
                try {
                  await store.deleteItemAsync(modeKey, modeOpts);
                } catch {
                  // Preserve primary error.
                }
              }
            }
          }

          succeeded = true;
          return [
            supportsAccessibility
              ? '1. 7 个 KeychainAccessibilityConstant 全部核对通过（0~6）'
              : '1. Android 不支持 Keychain 访问级别，本次只验证服务隔离。',
            '2. 将同一临时键写入 alpha 和 beta 两个服务',
            `3. 读取校验：alpha="${valA}", beta="${valB}", default=null`,
            `4. 删除 alpha 后：alpha=null, beta="${valBAfter}"（隔离性通过）`,
            '5. 删除 beta 后：beta=null（已清理）',
            ...(supportsAccessibility
              ? [`6. 全部访问级别实测：${accessibilityNotes.join(', ')}`]
              : []),
          ].join('\n');
        } finally {
          if (succeeded) {
            await store.deleteItemAsync(key, optsA);
            await store.deleteItemAsync(key, optsB);
          } else {
            try {
              await store.deleteItemAsync(key, optsA);
            } catch {
              // Preserve primary error.
            }
            try {
              await store.deleteItemAsync(key, optsB);
            } catch {
              // Preserve primary error.
            }
          }
        }
      }}
    />
  );
}
