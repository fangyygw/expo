import { Text } from 'react-native';
import * as API from 'expo-screen-orientation';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "已移除订阅的计数为 0，同时对照订阅收到至少一次方向变化。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let removedCount = 0;
    const removed = API.addOrientationChangeListener(() => { removedCount++; });
    API.removeOrientationChangeListener(removed);
    const baseline = removedCount;
    let observed = 0;
    const control = API.addOrientationChangeListener(() => { observed++; });
    try {
      const deadline = Date.now() + 20000;
      while (!observed && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 250));
      if (!observed) throw new CaseConditionError('没有观察到旋转事件，请打开自动旋转后重试。');
      assertResult(removedCount === baseline, '移除后仍收到旋转事件。');
      return '退订后新增：0；对照：' + observed;
    } finally {
      API.removeOrientationChangeListener(control);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用支持方向锁定的移动设备。在系统设置打开自动旋转后测试。 关闭其他方向监听用例，避免影响其他测试。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「删除单条方向监听」，程序先注册后移除待测订阅。"}</Text>
        <Text>{"2. 在 20 秒内旋转设备，例如从竖屏转至横屏。查看已移除订阅和对照订阅的计数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"删除单条方向监听"}>
        <ActionButton
          label={"删除单条方向监听"}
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
