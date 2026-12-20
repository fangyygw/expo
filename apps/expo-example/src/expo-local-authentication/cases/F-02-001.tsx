import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-02-001'];

const TYPE_LABELS: Record<number, string> = {
  [LocalAuthentication.AuthenticationType.FINGERPRINT]: 'FINGERPRINT(1)',
  [LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION]: 'FACIAL_RECOGNITION(2)',
  [LocalAuthentication.AuthenticationType.IRIS]: 'IRIS(3)',
};

export default function TestCase() {
  return (
    <LocalAuthCase
      spec={spec}
      execute={async () => {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

        if (typeof hasHardware !== 'boolean') {
          throw new Error(`hasHardwareAsync 返回非布尔值：${String(hasHardware)}`);
        }
        if (!Array.isArray(types)) {
          throw new Error(`supportedAuthenticationTypesAsync 返回非数组：${String(types)}`);
        }
        for (const t of types) {
          if (!(t in TYPE_LABELS)) {
            throw new Error(`返回了未知的 AuthenticationType 值：${String(t)}`);
          }
        }
        if (String(Platform.OS) === 'harmony') {
          if (hasHardware !== (types.length > 0)) {
            throw new Error(
              `逻辑不一致：hasHardwareAsync=${String(hasHardware)}，但 supportedAuthenticationTypesAsync=${JSON.stringify(types)}`
            );
          }
        } else if (hasHardware && types.length === 0) {
          throw new Error(
            `逻辑不一致：hasHardwareAsync=true，但 supportedAuthenticationTypesAsync=[]`
          );
        }

        return [
          `1. hasHardwareAsync() => ${String(hasHardware)}`,
          `2. supportedAuthenticationTypesAsync() => [${types.map((t) => TYPE_LABELS[t]).join(', ') || '无'}]`,
          '3. 类型校验与逻辑一致性断言全部通过',
        ].join('\n');
      }}
    />
  );
}
