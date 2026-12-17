import { randomUUID } from 'expo-crypto';
import * as store from 'expo-secure-store';
import { useRef } from 'react';
import { Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

export default function ProtectedItem() {
  const { run, state } = useCaseResult();
  const lock = useRef(false);
  async function test() {
    if (lock.current) throw new CaseConditionError('正在验证');
    if (!store.canUseBiometricAuthentication())
      throw new CaseConditionError('此设备没有录入满足安全级别的生物认证方式');
    const key = 'expo-biometric-' + randomUUID(),
      value = randomUUID();
    const options = { requireAuthentication: true, authenticationPrompt: '验证示例安全存储' };
    lock.current = true;
    try {
      await store.setItemAsync(key, value, options);
      const returned = await store.getItemAsync(key, options);
      if (returned !== value) throw new Error('读取结果不匹配');
      return '临时数据通过认证并成功读回。没有显示或记录原文。';
    } finally {
      try {
        await store.deleteItemAsync(key);
      } finally {
        lock.current = false;
      }
    }
  }
  return (
    <>
      <Panel eyebrow="用例说明" title="生物认证保护">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已开启锁屏密码并录入符合条件的指纹或面容。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「运行认证读写」，按系统提示认证，查看「执行结果」。</Text>
        <Text>2. 再次点击「运行认证读写」，取消系统弹窗，确认页面显示认证错误。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>认证成功时读回匹配的测试值。取消时读写没有成功。结束后清理临时键。</Text>
      </Panel>
      <Panel eyebrow="交互测试">
        <ActionButton
          label="运行认证读写"
          disabled={state.phase === 'running'}
          onPress={() => void run(test)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="实际读回值与随机样本相同" state={state} />
      </Panel>
    </>
  );
}
