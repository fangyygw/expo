import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-04-001'];

export default function TestCase() {
  return (
    <LocalAuthCase
      spec={spec}
      execute={() => {
        if (String(Platform.OS) === 'harmony') {
          throw new CaseConditionError(
            'AuthenticationType.IRIS、promptSubtitle、promptDescription、requireConfirmation 为 Android 特有，fallbackLabel 为 iOS 特有，HarmonyOS 不适用。在 HarmonyOS 上请使用 promptMessage、disableDeviceFallback 与 biometricsSecurityLevel。'
          );
        }
        return `当前平台 ${Platform.OS} 支持对应的平台特有选项`;
      }}
    />
  );
}
