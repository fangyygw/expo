import * as API from 'expo-notifications';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { testNotificationId, withPresented } from '../notificationFixtures';

const expected =
  'setNotificationHandler(null) 时前台默认抑制（不进入通知栏）；设置自定义处理器返回 banner/list 后进入通知栏并触发回调。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.getPermissionsAsync()).granted) {
      throw new CaseConditionError('请先授予系统通知权限。');
    }
    const suppressedId = testNotificationId('suppressed');
    API.setNotificationHandler(null);
    try {
      await API.scheduleNotificationAsync({
        identifier: suppressedId,
        content: { title: '不应展示', body: 'handler=null 前台应抑制' },
        trigger: null,
      });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const suppressedList = await API.getPresentedNotificationsAsync();
      assertResult(
        !suppressedList.some((row) => row.request.identifier === suppressedId),
        'setNotificationHandler(null) 时前台通知不应进入通知栏（ID：' + suppressedId + '）。'
      );
    } finally {
      await API.dismissNotificationAsync(suppressedId).catch(() => {});
    }
    return withPresented(async (id, handled) => {
      assertResult(handled, '前台通知没有经过本轮定义的处理器。');
      return `1. handler=null 时通知 ${suppressedId} 已按上游默认行为抑制；\n2. 自定义 handler 收到通知 ${id} 并已展示至通知栏。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'可在 iOS / Android / HarmonyOS 真机运行；请先授予系统通知权限并保持应用在前台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对前台通知处理器」，程序会先在 handler=null 时投递并确认被抑制，再安装自定义 handler 确认展示。'}</Text>
        <Text>{'2. 在「执行结果」核对两步结果，观察第二条通知横幅与提示音。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对前台通知处理器">
        <ActionButton
          label="核对前台通知处理器"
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
