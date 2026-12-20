import { Platform } from 'react-native';
import { CaseConditionError } from '../../registry';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';

const spec = secureStoreCases['F-03-001'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() => {
        if (Platform.OS !== 'ios') {
          throw new CaseConditionError(
            'options.accessGroup 为 iOS 平台特有（对应 iOS Keychain Access Group 跨应用共享），当前平台不适用。如需在应用内按业务隔离存储键，请使用 options.keychainService。'
          );
        }
        return `当前平台 ${Platform.OS} 可配置 Keychain accessGroup`;
      }}
    />
  );
}
