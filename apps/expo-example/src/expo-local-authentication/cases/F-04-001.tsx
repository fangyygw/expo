import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-04-001'];

export default function TestCase() {
  return (
    <LocalAuthCase
      spec={spec}
      manual={Platform.OS === 'android'}
      execute={async () => {
        if (Platform.OS !== 'android') {
          const supportedAlternatives =
            Platform.OS === 'ios'
              ? 'promptMessage、cancelLabel、disableDeviceFallback 与 fallbackLabel'
              : 'promptMessage、cancelLabel、disableDeviceFallback 与 biometricsSecurityLevel';
          throw new CaseConditionError(
            `当前平台为 ${Platform.OS}：promptSubtitle、promptDescription、requireConfirmation 与 AuthenticationType.IRIS 为 Android 平台特有 API，不适用于 ${Platform.OS}。请使用 ${supportedAlternatives}。`
          );
        }

        if (LocalAuthentication.AuthenticationType.IRIS !== 3) {
          throw new Error(
            `AuthenticationType.IRIS 枚举值异常：期望 3，实际 ${String(LocalAuthentication.AuthenticationType.IRIS)}`
          );
        }

        const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (!Array.isArray(supportedTypes)) {
          throw new Error(`supportedAuthenticationTypesAsync 返回非数组：${String(supportedTypes)}`);
        }
        const hasIris = supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS);

        const options: LocalAuthentication.LocalAuthenticationOptions = {
          promptMessage: '验证 Android 扩展弹窗',
          promptSubtitle: '副标题示例',
          promptDescription: '扩展说明文本示例',
          requireConfirmation: true,
          cancelLabel: '取消',
        };
        const result = await LocalAuthentication.authenticateAsync(options);
        if (typeof result?.success !== 'boolean') {
          throw new Error(`authenticateAsync 返回结构异常：${JSON.stringify(result)}`);
        }
        if (!result.success && typeof result.error !== 'string') {
          throw new Error(`认证失败时缺少 error 字段：${JSON.stringify(result)}`);
        }

        return [
          `1. AuthenticationType.IRIS === ${LocalAuthentication.AuthenticationType.IRIS}`,
          `2. supportedAuthenticationTypesAsync() => ${JSON.stringify(supportedTypes)}（支持虹膜=${String(hasIris)}）`,
          `3. 请求参数：${JSON.stringify(options)}`,
          `4. 返回结果：${JSON.stringify(result)}`,
          '5. 请人工核对 Android 弹窗副标题、扩展说明文本与二次确认按钮显示效果',
        ].join('\n');
      }}
    />
  );
}
