import * as Speech from 'expo-speech';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'iOS 与 Web 支持 pause() / resume() 并正常控制播报；Android 与 HarmonyOS 按预期抛出 UnavailabilityError 并提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'ios' || Platform.OS === 'web') {
      let errMsg: string | null = null;
      try {
        await Speech.stop();
        Speech.speak('Expo pause and resume capability verification sentence.', {
          volume: 0.2,
          onError: (err) => {
            errMsg = err?.message || String(err);
          },
        });
        await new Promise((r) => setTimeout(r, 300));
        await Speech.pause();
        await new Promise((r) => setTimeout(r, 200));
        await Speech.resume();
        assertResult(errMsg === null, 'pause/resume 期间报错：' + String(errMsg));
        return `平台 ${Platform.OS}：pause() 与 resume() 调用完成，无异常。`;
      } finally {
        await Speech.stop().catch(() => {});
      }
    }

    let caught = false;
    let detail = '';
    try {
      await Speech.pause();
    } catch (error) {
      const code = (error as { code?: string })?.code;
      const msg = error instanceof Error ? error.message : String(error);
      detail = code ? `${code}: ${msg}` : msg;
      caught = code === 'ERR_UNAVAILABLE' || /not available/i.test(msg);
    }
    assertResult(caught, `不支持平台（${Platform.OS}）调用 Speech.pause() 未返回 UnavailabilityError：${detail}`);
    throw new CaseConditionError(
      `当前平台（${Platform.OS}）不支持 Speech.pause / Speech.resume（仅 iOS 与 Web 支持），已按预期返回 UnavailabilityError（${detail}）。`
    );
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行：iOS 与 Web 执行真实暂停/恢复断言；Android 与 HarmonyOS 验证不可用错误契约。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检测暂停与恢复能力」。'}</Text>
        <Text>{'2. 在 Result 中查看当前平台的真实执行结论或不可用说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="暂停与恢复播报平台能力">
        <ActionButton
          label="检测暂停与恢复能力"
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
