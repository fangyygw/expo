import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { UnavailabilityError } from 'expo-modules-core';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-03-002'];
const ALLOWED_CANCEL_ERRORS = new Set([
  'app_cancel',
  'user_cancel',
  'not_enrolled',
  'not_available',
]);
const CANCEL_SETTLE_TIMEOUT_MS = 5000;

async function assertIosCancelUnavailable(): Promise<string> {
  let cancelUnavailable = false;
  let cancelErrMsg = '';
  try {
    await LocalAuthentication.cancelAuthenticate();
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (err instanceof UnavailabilityError || code === 'ERR_UNAVAILABLE') {
      cancelUnavailable = true;
      cancelErrMsg = err instanceof Error ? err.message : String(err);
    } else {
      throw err;
    }
  }
  if (!cancelUnavailable) {
    throw new Error(
      'iOS 平台调用 cancelAuthenticate() 预期抛出 UnavailabilityError（ERR_UNAVAILABLE），但未抛错。'
    );
  }
  return cancelErrMsg;
}

export default function TestCase() {
  return (
    <LocalAuthCase
      spec={spec}
      execute={async () => {
        const logs: string[] = [];

        let emptyPromptRejected = false;
        let errorMessage = '';
        try {
          await LocalAuthentication.authenticateAsync({ promptMessage: '' });
        } catch (err) {
          emptyPromptRejected = true;
          errorMessage = err instanceof Error ? err.message : String(err);
        }
        if (!emptyPromptRejected) {
          throw new Error('传入空字符串 promptMessage 时未抛出参数校验异常');
        }
        logs.push(`1. 空 promptMessage 拦截成功：${errorMessage}`);

        if (Platform.OS === 'ios') {
          const cancelErrMsg = await assertIosCancelUnavailable();
          logs.push(`2. iOS cancelAuthenticate() 预期拒绝（ERR_UNAVAILABLE）：${cancelErrMsg}`);
          return logs.join('\n');
        }

        await LocalAuthentication.cancelAuthenticate();
        logs.push('2. 空闲态 cancelAuthenticate() 安全 resolve，无崩溃');

        let firstSettled = false;
        let cancelTimer: ReturnType<typeof setTimeout> | undefined;
        let guardTimer: ReturnType<typeof setTimeout> | undefined;
        const startAt = Date.now();
        const firstPromise = LocalAuthentication.authenticateAsync({
          promptMessage: '自动取消与并发锁校验（请勿验证）',
          cancelLabel: '取消',
        }).then((res) => {
          firstSettled = true;
          return res;
        });

        // Verify concurrent call immediately rejects with app_cancel while first call is active.
        const secondResult = await LocalAuthentication.authenticateAsync({
          promptMessage: '并发调用校验',
        });

        cancelTimer = setTimeout(() => {
          if (!firstSettled) {
            void LocalAuthentication.cancelAuthenticate().catch(() => {
              // Cancellation outcome is asserted through firstPromise below.
            });
          }
        }, 250);

        let firstResult: LocalAuthentication.LocalAuthenticationResult;
        try {
          firstResult = await Promise.race([
            firstPromise,
            new Promise<never>((_, reject) => {
              guardTimer = setTimeout(() => {
                reject(
                  new Error(
                    `cancelAuthenticate() 调用后 ${CANCEL_SETTLE_TIMEOUT_MS}ms 内 authenticateAsync 未结束（可能存在 Promise 挂起）`
                  )
                );
              }, CANCEL_SETTLE_TIMEOUT_MS);
            }),
          ]);
        } finally {
          if (cancelTimer !== undefined) clearTimeout(cancelTimer);
          if (guardTimer !== undefined) clearTimeout(guardTimer);
        }

        const elapsedMs = Date.now() - startAt;
        if (typeof firstResult?.success !== 'boolean') {
          throw new Error(`authenticateAsync 返回结构异常：${JSON.stringify(firstResult)}`);
        }
        const firstErr = !firstResult.success ? firstResult.error : '';
        if (firstResult.success || !ALLOWED_CANCEL_ERRORS.has(firstErr)) {
          throw new Error(
            `运行中取消未返回预期错误码（app_cancel/user_cancel/not_enrolled/not_available），实际：${JSON.stringify(firstResult)}（若在 250ms 内主动完成了验证，请重试且勿操作）`
          );
        }

        const deviceUnavailable = firstErr === 'not_enrolled' || firstErr === 'not_available';
        if (deviceUnavailable) {
          logs.push(
            `3. 设备当前不可认证（${firstErr}），跳过并发锁 app_cancel 断言；second=${JSON.stringify(secondResult)}`
          );
        } else {
          if (secondResult.success || secondResult.error !== 'app_cancel') {
            throw new Error(
              `并发 authenticateAsync() 预期返回 { success: false, error: "app_cancel" }，实际：${JSON.stringify(secondResult)}`
            );
          }
          logs.push(`3. 并发调用正确拦截返回 app_cancel：${JSON.stringify(secondResult)}`);
        }

        logs.push(
          `4. 运行中 cancelAuthenticate() 正常结束（耗时 ${elapsedMs}ms）：${JSON.stringify(firstResult)}`
        );
        return logs.join('\n');
      }}
    />
  );
}
