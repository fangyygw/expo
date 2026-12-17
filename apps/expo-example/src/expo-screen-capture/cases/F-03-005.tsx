import { Text } from 'react-native';
import * as API from 'expo-screen-capture';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "对照订阅接收到截图回调。已移除的监听没有收到事件。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.isAvailableAsync()) || !(await API.getPermissionsAsync()).granted) {
      throw new CaseConditionError('当前平台无截图能力或未授予检测权限。');
    }

    let removedCount = 0;
    const removed = API.addScreenshotListener(() => { removedCount++; });
    API.removeScreenshotListener(removed);

    let count = 0;
    const control = API.addScreenshotListener(() => { count++; });
    try {
      const deadline = Date.now() + 20000;
      while (!count && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 250));
      assertResult(count > 0, '没有收到截图事件，请确认已使用系统截图。');
      assertResult(removedCount === 0, '已退订监听仍收到截图。');
      return '对照回调：' + count + '；退订组：0';
    } finally {
      control.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用装有截图检测模块的移动测试包。 先授予截图检测所需权限，确保当前页面可以截图。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「移除截图监听」。代码会先移除待测订阅，并保持对照订阅。"}</Text>
        <Text>{"2. 在 20 秒内使用设备的系统截图操作截取此测试页面。"}</Text>
        <Text>{"3. 查看「执行结果」的截图回调计数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"移除截图监听"}>
        <ActionButton
          label={"移除截图监听"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
