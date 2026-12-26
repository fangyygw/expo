import * as Speech from 'expo-speech';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'isSpeakingAsync 返回布尔值，maxSpeechInputLength 为正数，VoiceQuality 包含 Default 与 Enhanced。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const speaking = await Speech.isSpeakingAsync();
    assertResult(typeof speaking === 'boolean', 'isSpeakingAsync 应返回布尔值');
    const maxLen = Speech.maxSpeechInputLength;
    assertResult(typeof maxLen === 'number' && maxLen > 0, 'maxSpeechInputLength 应为正数');
    const defaultQuality = Speech.VoiceQuality.Default;
    const enhancedQuality = Speech.VoiceQuality.Enhanced;
    assertResult(defaultQuality === 'Default', 'VoiceQuality.Default 值异常：' + defaultQuality);
    assertResult(enhancedQuality === 'Enhanced', 'VoiceQuality.Enhanced 值异常：' + enhancedQuality);
    return [
      'isSpeakingAsync() = ' + String(speaking),
      'maxSpeechInputLength = ' + String(maxLen),
      'VoiceQuality = { Default: "' + defaultQuality + '", Enhanced: "' + enhancedQuality + '" }',
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在已安装示例应用的 iOS、Android 或 HarmonyOS 设备上运行，无需额外权限。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「检查引擎状态与常量」。'}</Text>
        <Text>{'2. 在 Result 中核对 isSpeakingAsync、maxSpeechInputLength 与 VoiceQuality 输出。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="引擎状态、最大长度与音色枚举">
        <ActionButton
          label="检查引擎状态与常量"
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
