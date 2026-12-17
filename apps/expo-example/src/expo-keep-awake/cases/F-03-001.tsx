import { useEffect } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-keep-awake';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "标签保持期间超过休眠阈值，设备屏幕仍点亮。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  useEffect(() => () => { void API.deactivateKeepAwake('expo-demo-awake-compat').catch(console.warn); }, []);
  async function verify() {
    if (!(await API.isAvailableAsync())) throw new CaseConditionError('此设备不支持屏幕常亮。');
    await API.activateKeepAwake('expo-demo-awake-compat');
    return '兼容方法已激活本页标签。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"设备设有有限的自动熄屏时间，关闭常亮开发选项。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「使用兼容方法激活常亮」。程序使用本页专用测试标签。"}</Text>
        <Text>{"2. 保持当前页面，静置超过系统熄屏时间。确认屏幕保持亮起，退出用例后标签自动释放。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"使用兼容方法激活常亮"}>
        <ActionButton
          label={"使用兼容方法激活常亮"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === "success"} />
      </Panel>
    </>
  );
}
