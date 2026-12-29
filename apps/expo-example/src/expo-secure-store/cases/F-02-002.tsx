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

async function assertAsyncThrows(label: string, fn: () => Promise<unknown>) {
  let rejected = false;
  try {
    await fn();
  } catch {
    rejected = true;
  }
  verify(rejected, `${label} 未抛出异常`);
}

function assertSyncThrows(label: string, fn: () => unknown) {
  let rejected = false;
  try {
    fn();
  } catch {
    rejected = true;
  }
  verify(rejected, `${label} 未抛出异常`);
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
        const key = 'expo-edge-' + randomUUID();
        let succeeded = false;

        try {
          // 1. 非法 key 校验（异步 + 同步）
          for (const badKey of ['', 'bad key', 'key@1']) {
            await assertAsyncThrows(`getItemAsync(${JSON.stringify(badKey)})`, () =>
              store.getItemAsync(badKey)
            );
            await assertAsyncThrows(`setItemAsync(${JSON.stringify(badKey)})`, () =>
              store.setItemAsync(badKey, 'value')
            );
            await assertAsyncThrows(`deleteItemAsync(${JSON.stringify(badKey)})`, () =>
              store.deleteItemAsync(badKey)
            );
            assertSyncThrows(`getItem(${JSON.stringify(badKey)})`, () => store.getItem(badKey));
            assertSyncThrows(`setItem(${JSON.stringify(badKey)})`, () =>
              store.setItem(badKey, 'value')
            );
          }
          logs.push('1. 异步与同步 API 对非法 key（"", "bad key", "key@1"）均正确拦截抛错');

          // 2. 非法 value 校验（使用临时 key，避免残留静态键）
          await assertAsyncThrows('setItemAsync(non-string)', () =>
            store.setItemAsync(key, 123 as unknown as string)
          );
          assertSyncThrows('setItem(non-string)', () =>
            store.setItem(key, 123 as unknown as string)
          );
          logs.push(`2. 异步与同步 API 对非字符串 value 均正确拦截抛错（key=${key}）`);

          const nearLimitValue = 'b'.repeat(900);
          await store.setItemAsync(key, nearLimitValue);
          const nearLimitRead = await store.getItemAsync(key);
          verify(
            nearLimitRead === nearLimitValue,
            `900 字节字符串回读不一致：期望长度 900，实际 ${nearLimitRead === null ? 'null' : String(nearLimitRead.length)}`
          );
          await store.deleteItemAsync(key);

          // 3. 长值与同步生物认证限制（按平台真实断言）
          const largeValue = 'a'.repeat(1200);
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
              `同步 setItem(requireAuthentication=true) 未返回预期错误：${JSON.stringify(syncAuthErr)}`
            );

            let syncGetAuthErr: { code?: string; message: string } | null = null;
            try {
              store.getItem(key, { requireAuthentication: true });
            } catch (err) {
              syncGetAuthErr = errorInfo(err);
            }
            verify(
              syncGetAuthErr !== null &&
                (syncGetAuthErr.code === 'ERR_SECURESTORE_ASYNC_REQUIRED' ||
                  syncGetAuthErr.message.includes('async')),
              `同步 getItem(requireAuthentication=true) 未返回预期错误：${JSON.stringify(syncGetAuthErr)}`
            );
            logs.push(
              `3. 900B 往返通过；同步 setItem/getItem(requireAuthentication=true) 均正确拒绝：${syncAuthErr?.code ?? syncAuthErr?.message} / ${syncGetAuthErr?.code ?? syncGetAuthErr?.message}`
            );

            let tooLargeErr: { code?: string; message: string } | null = null;
            try {
              await store.setItemAsync(key, largeValue);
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
              `4. HarmonyOS 超长值 (1200B > 1024B) 正确返回系统限制错误：${tooLargeErr?.code ?? tooLargeErr?.message}`
            );
          } else {
            await store.setItemAsync(key, largeValue);
            const readBack = await store.getItemAsync(key);
            verify(
              readBack === largeValue,
              `1200 字节字符串回读不一致：期望长度 ${largeValue.length}，实际 ${readBack === null ? 'null' : String(readBack.length)}`
            );
            await store.deleteItemAsync(key);
            const afterDelete = await store.getItemAsync(key);
            verify(afterDelete === null, `删除 1200 字节测试键后应返回 null，实际 ${JSON.stringify(afterDelete)}`);
            logs.push(
              `3. 当前平台 ${Platform.OS} 完成 900B 与 1200B 字符串往返并校验删除后为 null`
            );
          }

          succeeded = true;
          return logs.join('\n');
        } finally {
          if (succeeded) {
            await store.deleteItemAsync(key);
          } else {
            try {
              await store.deleteItemAsync(key);
            } catch {
              // Preserve primary error.
            }
          }
        }
      }}
    />
  );
}
