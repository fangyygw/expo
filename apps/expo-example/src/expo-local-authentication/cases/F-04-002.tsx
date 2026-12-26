import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-04-002'];

export default function TestCase() {
  return (
    <LocalAuthCase
      spec={spec}
      manual={Platform.OS === 'ios'}
      execute={async () => {
        if (Platform.OS !== 'ios') {
          throw new CaseConditionError(
            `当前平台为 ${Platform.OS}：fallbackLabel 为 iOS 平台特有选项，不适用于 ${Platform.OS}。在 Android / HarmonyOS 上请使用 promptMessage、cancelLabel 与 disableDeviceFallback。`
          );
        }

        const options: LocalAuthentication.LocalAuthenticationOptions = {
          promptMessage: '验证 iOS 回退按钮文案',
          fallbackLabel: '使用自定义口令',
          cancelLabel: '取消',
          disableDeviceFallback: true,
        };
        const result = await LocalAuthentication.authenticateAsync(options);
        if (typeof result?.success !== 'boolean') {
          throw new Error(`authenticateAsync 返回结构异常：${JSON.stringify(result)}`);
        }
        if (!result.success && typeof result.error !== 'string') {
          throw new Error(`认证失败时缺少 error 字段：${JSON.stringify(result)}`);
        }

        return [
          `1. 请求参数：${JSON.stringify(options)}`,
          `2. 返回结果：${JSON.stringify(result)}`,
          '3. 请人工核对 iOS 系统弹窗在触发回退时按钮是否显示「使用自定义口令」',
        ].join('\n');
      }}
    />
  );
}
