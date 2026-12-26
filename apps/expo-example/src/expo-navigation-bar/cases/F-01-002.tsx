import * as NavigationBar from 'expo-navigation-bar';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android 与 HarmonyOS 订阅后切换可见性应收到至少 1 条合法事件并更新 Hook；iOS 抛出 UnavailabilityError 并提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const visibility = NavigationBar.useVisibility();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      let unavailable = false;
      try {
        const sub = NavigationBar.addVisibilityListener(() => {});
        sub.remove();
      } catch (error) {
        const code = (error as { code?: string })?.code;
        const msg = error instanceof Error ? error.message : String(error);
        unavailable = code === 'ERR_UNAVAILABLE' || /not available/i.test(msg);
      }
      assertResult(unavailable, `不支持平台（${Platform.OS}）addVisibilityListener 未抛出 UnavailabilityError`);
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持系统导航栏可见性监听（仅 Android 与 HarmonyOS 支持），已按预期返回 UnavailabilityError。`
      );
    }

    const initial = await NavigationBar.getVisibilityAsync();
    const events: NavigationBar.NavigationBarVisibilityEvent[] = [];
    const subscription = NavigationBar.addVisibilityListener((event) => {
      events.push(event);
    });
    try {
      await NavigationBar.setVisibilityAsync(initial === 'hidden' ? 'visible' : 'hidden');
      await new Promise((r) => setTimeout(r, 250));
      await NavigationBar.setVisibilityAsync(initial);
      await new Promise((r) => setTimeout(r, 250));

      assertResult(events.length >= 1, '切换可见性后未收到 addVisibilityListener 回调');
      for (const ev of events) {
        assertResult(
          ev.visibility === 'visible' || ev.visibility === 'hidden',
          `事件 visibility 非法：${ev.visibility}`
        );
        assertResult(typeof ev.rawVisibility === 'number', '事件缺少数字类型 rawVisibility');
      }
      return `收到事件数=${events.length} | 事件序列：${events
        .map((e) => `${e.visibility}(raw=${e.rawVisibility})`)
        .join(' → ')} | Hook 当前值=${String(visibility)}`;
    } finally {
      subscription.remove();
      await NavigationBar.setVisibilityAsync(initial).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行：Android 与 HarmonyOS 触发真实监听事件；iOS 校验 UnavailabilityError。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 观察当前 useVisibility Hook 值，点击「验证监听与 Hook」。'}</Text>
        <Text>{'2. 在 Result 中核对捕获的可见性事件序列及自动恢复结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="可见性变更监听与 useVisibility Hook">
        <DataRow label="useVisibility()" value={String(visibility)} />
        <ActionButton
          label="验证监听与 Hook"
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
