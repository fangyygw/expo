import * as Speech from 'expo-speech';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '返回音色数组；若设备存在可用语音包，每项包含有效的 identifier、name、language 与 quality。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const voices = await Speech.getAvailableVoicesAsync();
    assertResult(Array.isArray(voices), 'getAvailableVoicesAsync 应返回数组');
    if (voices.length === 0) {
      throw new CaseConditionError('当前设备未安装离线 TTS 语音包。');
    }
    for (const voice of voices) {
      assertResult(typeof voice.identifier === 'string' && voice.identifier.length > 0, '音色缺少 identifier');
      assertResult(typeof voice.name === 'string' && voice.name.length > 0, '音色缺少 name');
      assertResult(typeof voice.language === 'string' && voice.language.length > 0, '音色缺少 language');
      assertResult(typeof voice.quality === 'string' && voice.quality.length > 0, '音色缺少 quality');
    }
    const sample = voices
      .slice(0, 3)
      .map((v) => `${v.name} (${v.language}, id=${v.identifier}, quality=${v.quality})`)
      .join('；');
    return `可用音色总数：${voices.length}\n前 3 项：${sample}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'设备需内置或下载至少一个 TTS 语音包，支持 iOS、Android 与 HarmonyOS。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「查询可用音色」。'}</Text>
        <Text>{'2. 在 Result 中查看音色总数与前 3 项语言/音色信息。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="查询系统可用音色列表">
        <ActionButton
          label="查询可用音色"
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
