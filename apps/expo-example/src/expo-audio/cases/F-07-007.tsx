import * as api from 'expo-audio';

import { Platform, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

import { assertResult } from '../../validation/publicTypes';

const expected = "初始流处于停止状态。开始采集前，原生流可尚未确定采样格式。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const { stream, isStreaming } = api.useAudioStream({ sampleRate: 48000, channels: 1 });
  async function verify() {

    const configured = stream.sampleRate === 48000 && stream.channels === 1;
    const pending = String(Platform.OS) !== 'harmony' && stream.sampleRate === 0 && stream.channels === 0;
    assertResult(!isStreaming && !stream.isStreaming && (configured || pending), '流初值不符');
    return configured ? '空闲，48000 Hz，1 声道' : '空闲，实际采样格式在 start() 后可用';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「创建 Hook 音频流」。"}</Text>
        <Text>{"2. 页面挂载时创建 Hook 对象，按钮读取当前字段。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"创建 Hook 音频流"}>
        <ActionButton
          label={"创建 Hook 音频流"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
