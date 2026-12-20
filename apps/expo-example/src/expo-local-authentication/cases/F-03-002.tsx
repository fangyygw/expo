import * as LocalAuthentication from 'expo-local-authentication';
import { UnavailabilityError } from 'expo-modules-core';
import { Platform } from 'react-native';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-03-002'];

export default function TestCase() {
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
          cancelSummary = `2. iOS 平台 cancelAuthenticate() 预期以 UnavailabilityError（ERR_UNAVAILABLE）拒绝：${cancelErrMsg}`;
        } else {
          await LocalAuthentication.cancelAuthenticate();
        }

        return [
          `1. authenticateAsync({ promptMessage: "" }) 正确拦截并抛错：${errorMessage}`,
          cancelSummary,
        ].join('\n');
      }}
    />
  );
}
