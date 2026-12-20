import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify } from '../testKey';

const spec = secureStoreCases['F-12-007'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={() => {
        const available = store.canUseBiometricAuthentication();
        verify(
          typeof available === 'boolean',
          `canUseBiometricAuthentication 应返回布尔值，实际为 ${typeof available}`
        );
        return [
          `1. 调用 SecureStore.canUseBiometricAuthentication()`,
          `2. 返回值：${String(available)}（${available ? '当前设备已录入满足 ATL3 安全级别的生物认证' : '当前设备未录入或硬件不支持 ATL3 生物认证'}）`,
        ].join('\n');
      }}
    />
  );
}
