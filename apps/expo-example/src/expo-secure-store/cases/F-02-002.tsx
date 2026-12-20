import { randomUUID } from 'expo-crypto';
import * as store from 'expo-secure-store';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify } from '../testKey';

const spec = secureStoreCases['F-02-002'];

function errorInfo(err: unknown): { code?: string; message: string } {
  if (err && typeof err === 'object') {
    const obj = err as { code?: unknown; message?: unknown };
    return {
      code: typeof obj.code === 'string' ? obj.code : undefined,
      message: typeof obj.message === 'string' ? obj.message : String(err),
    };
  }
  return { message: String(err) };
}

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={async () => {
        if (!(await store.isAvailableAsync())) {
          throw new CaseConditionError('当前宿主未提供安全存储能力。');
        }

        const logs: string[] = [];

        // 1. 非法 key 校验
        for (const badKey of ['', 'bad key', 'key@1']) {
          let rejected = false;
          try {
            await store.getItemAsync(badKey);
          } catch {
            rejected = true;
          }
          verify(rejected, `非法 key (${JSON.stringify(badKey)}) 未抛出异常`);
        }
        logs.push('1. 非法 key（"", "bad key", "key@1"）均在 JS 层正确拦截抛错');

        // 2. 非法 value 校验
        let badValueRejected = false;
        try {
          await store.setItemAsync('valid-key', 123 as unknown as string);
        } catch {
          badValueRejected = true;
        }
        verify(badValueRejected, '非字符串 value 未抛出异常');
        logs.push('2. 非字符串 value 正确拦截抛错');

        const key = 'expo-edge-' + randomUUID();
        try {
          // 3. HarmonyOS 同步接口不支持生物认证弹窗
          if (String(Platform.OS) === 'harmony') {
            let syncAuthErr: { code?: string; message: string } | null = null;
            try {
              store.setItem(key, 'secret', { requireAuthentication: true });
            } catch (err) {
              syncAuthErr = errorInfo(err);
            }
            verify(
              syncAuthErr !== null &&
                (syncAuthErr.code === 'ERR_SECURESTORE_ASYNC_REQUIRED' ||
                  syncAuthErr.message.includes('async')),
              `同步接口 requireAuthentication: true 未返回预期错误：${JSON.stringify(syncAuthErr)}`
            );
            logs.push(
              `3. HarmonyOS 同步 setItem(requireAuthentication=true) 正确拒绝：${syncAuthErr?.code ?? syncAuthErr?.message}`
            );

            // 4. HarmonyOS AssetStore 1024 字节明文上限校验
            let tooLargeErr: { code?: string; message: string } | null = null;
            try {
              await store.setItemAsync(key, 'a'.repeat(1200));
            } catch (err) {
              tooLargeErr = errorInfo(err);
            }
            verify(
              tooLargeErr !== null &&
                (tooLargeErr.code === 'ERR_SECURESTORE_VALUE_TOO_LARGE' ||
                  tooLargeErr.message.includes('1024')),
              `超长明文 (>1024B) 未返回预期错误：${JSON.stringify(tooLargeErr)}`
            );
            logs.push(
              `4. HarmonyOS 超长值 (>1024B) 正确返回系统限制错误：${tooLargeErr?.code ?? tooLargeErr?.message}`
            );
          } else {
            logs.push(`3. 当前平台 ${Platform.OS} 跳过 HarmonyOS 专有边界断言`);
          }
        } finally {
          await store.deleteItemAsync(key);
        }

        return logs.join('\n');
      }}
    />
  );
}
