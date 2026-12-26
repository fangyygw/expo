import { Platform, Text } from 'react-native';
import * as API from 'expo-background-task';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 平台创建可移除的到期订阅（需实际后台到期才触发回调）；HarmonyOS / Android 平台预期直接显示「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      throw new CaseConditionError(
        '该 API（addExpirationListener）为 iOS 平台特有（@platform ios），由 iOS 后台执行器在任务到期时触发，当前平台（' + Platform.OS + '）不适用。'
      );
    }
    let count = 0;
    const subscription = API.addExpirationListener(() => {
      count++;
    });
    try {
      assertResult(typeof subscription.remove === 'function', '订阅对象缺少 remove 方法。');
      return `已登记 iOS 到期监听，当前回调数：${count}。系统到期事件须在实际后台时限中采集。`;
    } finally {
      subscription.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'该 API 为 iOS 平台特有（@platform ios），仅适用于 iOS 后台执行器；在 Android / HarmonyOS 上点击测试按钮后预期直接进入「条件不满足」。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击下方「监听 iOS 调度到期」按钮。'}</Text>
        <Text>{'2. 在 Android / HarmonyOS 上确认 Result 显示「条件不满足」及平台说明；在 iOS 上确认订阅创建成功。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="监听 iOS 调度到期">
        <ActionButton
          label="监听 iOS 调度到期"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
