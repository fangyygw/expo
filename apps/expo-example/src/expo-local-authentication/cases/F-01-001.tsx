import * as LocalAuthentication from 'expo-local-authentication';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-01-001'];

export default function TestCase() {
  return (
    <LocalAuthCase
      spec={spec}
      execute={() => {
        const fns = [
          'hasHardwareAsync',
          'supportedAuthenticationTypesAsync',
          'isEnrolledAsync',
          'getEnrolledLevelAsync',
          'authenticateAsync',
          'cancelAuthenticate',
        ] as const;

        const missing = fns.filter((name) => typeof LocalAuthentication[name] !== 'function');
        if (missing.length > 0) {
          throw new Error(`缺少公开函数导出：${missing.join(', ')}`);
        }

        const { AuthenticationType, SecurityLevel } = LocalAuthentication;
        if (
          AuthenticationType.FINGERPRINT !== 1 ||
          AuthenticationType.FACIAL_RECOGNITION !== 2 ||
          AuthenticationType.IRIS !== 3
        ) {
          throw new Error(`AuthenticationType 枚举值不匹配：${JSON.stringify(AuthenticationType)}`);
        }
        if (
          SecurityLevel.NONE !== 0 ||
          SecurityLevel.SECRET !== 1 ||
          SecurityLevel.BIOMETRIC_WEAK !== 2 ||
          SecurityLevel.BIOMETRIC_STRONG !== 3
        ) {
          throw new Error(`SecurityLevel 枚举值不匹配：${JSON.stringify(SecurityLevel)}`);
        }

        return [
          `已校验 6 个公开函数全部导出：${fns.join(', ')}`,
          `AuthenticationType = ${JSON.stringify({ FINGERPRINT: AuthenticationType.FINGERPRINT, FACIAL_RECOGNITION: AuthenticationType.FACIAL_RECOGNITION, IRIS: AuthenticationType.IRIS })}`,
          `SecurityLevel = ${JSON.stringify({ NONE: SecurityLevel.NONE, SECRET: SecurityLevel.SECRET, BIOMETRIC_WEAK: SecurityLevel.BIOMETRIC_WEAK, BIOMETRIC_STRONG: SecurityLevel.BIOMETRIC_STRONG })}`,
        ].join('\n');
      }}
    />
  );
}
