import { Text } from 'react-native';
import * as API from 'expo-keep-awake';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "最后一个常亮标签释放后恢复自动熄屏。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.isAvailableAsync())) throw new CaseConditionError('此设备不支持屏幕常亮。');
    await API.activateKeepAwakeAsync('expo-demo-awake-release');
    await API.deactivateKeepAwake('expo-demo-awake-release');
    return '专用标签已释放，等待人工观察熄屏。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"设备设有有限的自动熄屏时间，关闭常亮开发选项。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「释放常亮标签」。程序使用本页专用测试标签。"}</Text>
        <Text>{"2. 静置超过系统自动熄屏时长，确认屏幕是否恢复自动熄屏。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"释放常亮标签"}>
        <ActionButton
          label={"释放常亮标签"}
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
