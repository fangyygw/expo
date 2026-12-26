import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { UnavailabilityError } from 'expo-modules-core';
import { ActionButton } from '../../ui';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-03-002'];
const ALLOWED_CANCEL_ERRORS = new Set([
  'app_cancel',
  'user_cancel',
  'not_enrolled',
  'not_available',
]);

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
    throw new Error('iOS 平台调用 cancelAuthenticate() 预期抛出 UnavailabilityError（ERR_UNAVAILABLE），但未抛错。');
  }
  return cancelErrMsg;
}

export default function TestCase() {
  const [inFlightRunning, setInFlightRunning] = useState(false);
  const [inFlightLog, setInFlightLog] = useState<string | null>(null);
  const [inFlightOk, setInFlightOk] = useState<boolean | null>(null);

  async function runInFlightCancelCheck() {
    if (inFlightRunning) return;
    setInFlightRunning(true);
    setInFlightOk(null);
    setInFlightLog('正在发起 authenticateAsync，并计划在约 600ms 后调用 cancelAuthenticate()...');
    try {
      if (Platform.OS === 'ios') {
        const errMsg = await assertIosCancelUnavailable();
        setInFlightOk(true);
        setInFlightLog(`PASS：iOS 不支持 cancelAuthenticate()，预期拒绝（ERR_UNAVAILABLE）：${errMsg}`);
        return;
      }

      let cancelInvoked = false;
      const timer = setTimeout(() => {
        cancelInvoked = true;
        void LocalAuthentication.cancelAuthenticate().catch(() => {
          // Errors from cancelAuthenticate are observed through the auth result below.
        });
      }, 600);

      let result: LocalAuthentication.LocalAuthenticationResult;
      try {
        result = await LocalAuthentication.authenticateAsync({
          promptMessage: '将在约 600ms 后自动取消',
          cancelLabel: '取消',
        });
      } finally {
        clearTimeout(timer);
      }

      if (typeof result?.success !== 'boolean') {
        throw new Error(`authenticateAsync 返回结构异常：${JSON.stringify(result)}`);
      }
      const errCode = !result.success && typeof result.error === 'string' ? result.error : '';
      const accepted = !result.success && ALLOWED_CANCEL_ERRORS.has(errCode);
      setInFlightOk(accepted);
      setInFlightLog(
        [
          `${accepted ? 'PASS' : 'FAIL'}：cancelTriggered=${String(cancelInvoked)}，result=${JSON.stringify(result)}`,
          accepted
            ? `返回错误码 "${errCode}" 在预期集合（app_cancel / user_cancel / not_enrolled / not_available）内`
            : '未返回预期的取消或不可用错误码（若在 600ms 前完成了验证，请重试且勿主动验证）',
        ].join('\n')
      );
    } catch (err) {
      setInFlightOk(false);
      setInFlightLog(`FAIL：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setInFlightRunning(false);
    }
  }

  return (
    <LocalAuthCase
      spec={spec}
      execute={async () => {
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

        let cancelSummary = '2. 空闲态调用 cancelAuthenticate() 安全 resolve，无崩溃';
        if (Platform.OS === 'ios') {
          const cancelErrMsg = await assertIosCancelUnavailable();
          cancelSummary = `2. iOS 平台 cancelAuthenticate() 预期以 UnavailabilityError（ERR_UNAVAILABLE）拒绝：${cancelErrMsg}`;
        } else {
          await LocalAuthentication.cancelAuthenticate();
        }

        return [
          `1. authenticateAsync({ promptMessage: "" }) 正确拦截并抛错：${errorMessage}`,
          cancelSummary,
        ].join('\n');
      }}
      extraContent={
        <View style={styles.section}>
          <ActionButton
            label={inFlightRunning ? '运行中取消校验中...' : '测试运行中取消认证（约 600ms）'}
            disabled={inFlightRunning}
            onPress={() => void runInFlightCancelCheck()}
          />
          {inFlightLog ? (
            <Text
              style={[
                styles.log,
                inFlightOk === true && styles.logPass,
                inFlightOk === false && styles.logFail,
              ]}
            >
              {inFlightLog}
            </Text>
          ) : null}
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 12,
    gap: 8,
  },
  log: {
    fontSize: 12,
    lineHeight: 18,
    color: '#374151',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 10,
  },
  logPass: {
    color: '#065F46',
    backgroundColor: '#ECFDF5',
  },
  logFail: {
    color: '#991B1B',
    backgroundColor: '#FEF2F2',
  },
});
