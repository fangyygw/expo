import * as store from 'expo-secure-store';
import { SecureStoreCase } from '../SecureStoreCase';
import { secureStoreCases } from '../config';
import { verify } from '../testKey';

const spec = secureStoreCases['F-12-001'];

export default function TestCase() {
  return (
    <SecureStoreCase
      spec={spec}
      execute={async () => {
        const available = await store.isAvailableAsync();
        verify(available === true, `isAvailableAsync 应返回 true，实际为 ${String(available)}`);
        return [
          `1. 调用 SecureStore.isAvailableAsync()`,
          `2. 返回值：${String(available)}（符合预期）`,
        ].join('\n');
      }}
    />
  );
}
