import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checks, execute } from '../../validation/checks';

const expected =
  'JS 默认导出为空对象 {} 且原生 ExpoInsights 模块已注册；提供 getElapsedLaunchTime 的平台连续两次读取非负且不回退。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），不触发远程网络上报。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证启动遥测模块」。'}</Text>
        <Text>{'2. 在 Result 中核对 JS 导出与原生 ExpoInsights 模块注册情况。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="校验默认导出与原生启动监控模块注册">
        <ActionButton
          label="验证启动遥测模块"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(checks['expo-insights']![0]!))}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
