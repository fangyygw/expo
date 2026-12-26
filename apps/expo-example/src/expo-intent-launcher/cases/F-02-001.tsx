import * as IntentLauncher from 'expo-intent-launcher';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '返回 resultCode 整数，并人工确认打开了预期页面。系统取消状态也是有效的返回结果。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const isHarmony = String(Platform.OS) === 'harmony';
    if (!isHarmony && Platform.OS !== 'android') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）不支持原生 Intent / Want 页面跳转（仅 Android 与 HarmonyOS 支持）。`
      );
    }
    const result = isHarmony
      ? await IntentLauncher.startActivityAsync('ohos.want.action.viewData', {
          data: 'https://example.com/',
          category: 'entity.system.browsable',
        })
      : await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SETTINGS);
    assertResult(Number.isInteger(result?.resultCode), '没有收到有效的 resultCode');
    return JSON.stringify(result);
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 或 HarmonyOS 设备（HarmonyOS 需有可打开 HTTPS 网页的应用；iOS 显示条件不满足）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「打开测试页面」（Android 打开系统设置，HarmonyOS 打开 example.com）。'}</Text>
        <Text>{'2. 从系统页面返回，核对执行结果显示的 resultCode。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="打开页面并读取返回结果">
        <ActionButton
          label="打开测试页面"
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
