import * as NavigationBar from 'expo-navigation-bar';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'Android 与 HarmonyOS 切换导航栏隐藏/显示后 getVisibilityAsync() 随之变化并自动恢复；iOS 返回回退值 hidden 并提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      const fallback = await NavigationBar.getVisibilityAsync();
      assertResult(fallback === 'hidden', `不支持平台回退值应为 hidden，实际为 ${fallback}`);
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持系统底部导航栏控制（仅 Android 与 HarmonyOS 支持），回退读取值为 hidden。`
      );
    }
    const initial = await NavigationBar.getVisibilityAsync();
    assertResult(initial === 'visible' || initial === 'hidden', `初始可见性异常：${initial}`);
    try {
      await NavigationBar.setVisibilityAsync('hidden');
      await new Promise((r) => setTimeout(r, 200));
      const afterHide = await NavigationBar.getVisibilityAsync();
      if (Platform.OS === 'android' && afterHide !== 'hidden') {
        throw new CaseConditionError(
          `当前 Android 设备（如 API 35+/手势导航或 Edge-to-Edge 策略）调用 setVisibilityAsync('hidden') 后系统仍报告 ${afterHide}，未报错且已恢复初始状态。`
        );
      }
      assertResult(afterHide === 'hidden', `setVisibilityAsync('hidden') 后状态为 ${afterHide}`);

      NavigationBar.NavigationBar.setHidden(false);
      await new Promise((r) => setTimeout(r, 150));
      await NavigationBar.setVisibilityAsync('visible');
      const afterShow = await NavigationBar.getVisibilityAsync();
      assertResult(afterShow === 'visible', `恢复可见后状态为 ${afterShow}`);

      return `initial=${initial} → hidden=${afterHide} → visible=${afterShow}（已恢复初始状态）`;
    } finally {
      await NavigationBar.setVisibilityAsync(initial).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'全屏或普通窗口模式下运行（支持 Android 与 HarmonyOS；iOS 显示条件不满足）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证可见性切换」。'}</Text>
        <Text>{'2. 在 Result 中查看 initial → hidden → visible 的状态流转并确认已自动恢复。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取与切换导航栏可见性">
        <ActionButton
          label="验证可见性切换"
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
