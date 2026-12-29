import { randomUUID } from 'expo-crypto';
import * as store from 'expo-secure-store';
import { useRef } from 'react';
import { CaseConditionError } from '../../registry';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify } from '../testKey';

const spec = secureStoreCases['F-04-001'];

export default function ProtectedItem() {
  const lock = useRef(false);

  return (
    <SecureStoreCase
      spec={spec}
      execute={async () => {
        if (lock.current) {
          throw new CaseConditionError('已有生物认证流程正在进行，请完成后重试。');
        }
        if (!(await store.isAvailableAsync())) {
          throw new CaseConditionError('当前宿主未提供安全存储能力。');
        }
        if (!store.canUseBiometricAuthentication()) {
          throw new CaseConditionError('此设备未录入满足强生物认证安全级别的指纹或面容，无法测试生物认证保护。');
        }

        const key = 'expo-biometric-' + randomUUID();
        const value = randomUUID();
        const options: store.SecureStoreOptions = {
          requireAuthentication: true,
          authenticationPrompt: '验证示例安全存储',
        };
        lock.current = true;
        try {
          await store.setItemAsync(key, value, options);
          const returnedWithOpts = await store.getItemAsync(key, options);
          verify(returnedWithOpts === value, '带 requireAuthentication 读回结果与随机样本不匹配');

          const returnedAutoAuth = await store.getItemAsync(key, {
            authenticationPrompt: '验证示例安全存储（自动触发）',
          });
          verify(returnedAutoAuth === value, '省略 requireAuthentication 时自动触发认证读回结果不匹配');

          await store.deleteItemAsync(key);
          const afterDelete = await store.getItemAsync(key);
          verify(afterDelete === null, '删除认证保护项后应返回 null');

          return [
            `1. 临时键 ${key} 已通过生物认证写入（不打印明文）`,
            '2. 显式传入 requireAuthentication: true 读回校验一致',
            '3. 省略 requireAuthentication 时自动触发系统认证并读回一致',
            '4. deleteItemAsync() 清理后 getItemAsync() === null（全部断言通过）',
          ].join('\n');
        } catch (error) {
          const code =
            error && typeof error === 'object' && 'code' in error && typeof error.code === 'string'
              ? error.code
              : '';
          const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
          if (
            code === 'ERR_SECURESTORE_AUTH_CANCELED' ||
            code === 'ERR_SECURESTORE_AUTH_TIMEOUT' ||
            /User canceled|canceled the authentication|Biometric authentication canceled|timed out|用户取消/i.test(
              msg
            )
          ) {
            throw new CaseConditionError(`生物认证弹窗被取消或超时未完成认证：${msg}`);
          }
          throw error;
        } finally {
          try {
            await store.deleteItemAsync(key);
          } catch {
            // Best-effort cleanup if authentication was canceled before write completed.
          } finally {
            lock.current = false;
          }
        }
      }}
    />
  );
}
