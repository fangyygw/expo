import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import { LocalAuthCase } from '../LocalAuthCase';
import { localAuthCases } from '../config';

const spec = localAuthCases['F-02-002'];

const LEVEL_LABELS: Record<number, string> = {
  [LocalAuthentication.SecurityLevel.NONE]: 'NONE(0)',
  [LocalAuthentication.SecurityLevel.SECRET]: 'SECRET(1)',
  [LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK]: 'BIOMETRIC_WEAK(2)',
  [LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG]: 'BIOMETRIC_STRONG(3)',
};

export default function TestCase() {
  return (
    <LocalAuthCase
      spec={spec}
      execute={async () => {
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        const level = await LocalAuthentication.getEnrolledLevelAsync();

        if (typeof isEnrolled !== 'boolean') {
          throw new Error(`isEnrolledAsync 返回非布尔值：${String(isEnrolled)}`);
        }
        if (!(level in LEVEL_LABELS)) {
          throw new Error(`getEnrolledLevelAsync 返回了非法枚举值：${String(level)}`);
        }
        const minEnrolledLevel =
          Platform.OS === 'ios'
            ? LocalAuthentication.SecurityLevel.SECRET
            : LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK;
        if (isEnrolled && level < minEnrolledLevel) {
          throw new Error(`逻辑不一致：isEnrolled=true 但 SecurityLevel=${LEVEL_LABELS[level]}`);
        }
        if (!isEnrolled && level >= LocalAuthentication.SecurityLevel.BIOMETRIC_WEAK) {
          throw new Error(`逻辑不一致：isEnrolled=false 但 SecurityLevel=${LEVEL_LABELS[level]}`);
        }

        return [
          `1. isEnrolledAsync() => ${String(isEnrolled)}`,
          `2. getEnrolledLevelAsync() => ${LEVEL_LABELS[level]}`,
          '3. 录入状态与安全等级一致性断言全部通过',
        ].join('\n');
      }}
    />
  );
}
