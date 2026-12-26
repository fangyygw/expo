import { randomUUID } from 'expo-crypto';
import * as store from 'expo-secure-store';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify } from '../testKey';

const spec = secureStoreCases['F-03-001'];
const SHARED_ACCESS_GROUP = 'com.hoperun.expo.example.shared';

function isMissingEntitlementError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: unknown } | null)?.code;
  const combined = `${String(code ?? '')} ${message}`;
  return /-34018|errSecMissingEntitlement|entitlement|没有所需的授权|缺少.*授权/i.test(combined);
}

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={async () => {
        if (Platform.OS !== 'ios') {
          throw new CaseConditionError(
            `当前平台为 ${Platform.OS}：options.accessGroup 为 iOS 平台特有（对应 iOS Keychain Access Group 跨应用共享），不适用于 ${Platform.OS}。如需在应用内按业务隔离存储键，请使用 options.keychainService。`
          );
        }
        if (!(await store.isAvailableAsync())) {
          throw new CaseConditionError('当前宿主未提供安全存储能力。');
        }

        const key = 'expo-group-' + randomUUID();
        const sample = 'shared-group-sample-42';
        const opts: store.SecureStoreOptions = { accessGroup: SHARED_ACCESS_GROUP };
        let succeeded = false;
        try {
          await store.setItemAsync(key, sample, opts);
          const readBack = await store.getItemAsync(key, opts);
          verify(
            readBack === sample,
            `accessGroup 读回值不匹配：期望 "${sample}"，实际 ${JSON.stringify(readBack)}`
          );
          await store.deleteItemAsync(key, opts);
          const afterDelete = await store.getItemAsync(key, opts);
          verify(
            afterDelete === null,
            `accessGroup 删除后未返回 null：实际 ${JSON.stringify(afterDelete)}`
          );
          succeeded = true;
          return [
            `1. accessGroup = "${SHARED_ACCESS_GROUP}"`,
            `2. 临时键 ${key} setItemAsync -> getItemAsync === "${readBack}"`,
            '3. deleteItemAsync -> getItemAsync === null（已清理）',
          ].join('\n');
        } catch (err) {
          if (isMissingEntitlementError(err)) {
            throw new CaseConditionError(
              `当前 iOS 签名缺少 Keychain Sharing 权限（${SHARED_ACCESS_GROUP}，errSecMissingEntitlement / -34018），请在 Xcode Signing & Capabilities 中配置后重试。`
            );
          }
          throw err;
        } finally {
          if (succeeded) {
            await store.deleteItemAsync(key, opts);
          } else {
            try {
              await store.deleteItemAsync(key, opts);
            } catch {
              // Preserve primary error (e.g. missing entitlement).
            }
          }
        }
      }}
    />
  );
}
