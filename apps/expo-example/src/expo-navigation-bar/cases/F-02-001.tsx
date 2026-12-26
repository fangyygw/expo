import * as NavigationBar from 'expo-navigation-bar';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  'Android 与 HarmonyOS 依次调用 dark、light、auto、inverted 无报错并恢复 dark；iOS 提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持命令式设置导航栏按钮样式（仅 Android 与 HarmonyOS 支持）。`
      );
    }
    const styles: NavigationBar.NavigationBarStyle[] = ['dark', 'light', 'auto', 'inverted'];
    try {
      for (const s of styles) {
        NavigationBar.NavigationBar.setStyle(s);
        await new Promise((r) => setTimeout(r, 80));
      }
      NavigationBar.setStyle('auto');
      await new Promise((r) => setTimeout(r, 80));
      return `已成功应用样式序列：${styles.join(' → ')} → setStyle('auto')，已恢复 dark`;
    } finally {
      NavigationBar.NavigationBar.setStyle('dark');
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 或 HarmonyOS 设备（iOS 显示条件不满足）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「依次切换导航栏样式」。'}</Text>
        <Text>{'2. 在 Result 中确认所有样式均成功调用并自动恢复为 dark。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="命令式设置导航栏按钮样式">
        <ActionButton
          label="依次切换导航栏样式"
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
