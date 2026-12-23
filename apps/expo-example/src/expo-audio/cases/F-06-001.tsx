import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { requireMicrophone, restorePlaybackAudioMode, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "isStreaming 为 true，收到至少一个非空 PCM 缓冲。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    await requireMicrophone();
    const stream = new api.AudioModule.AudioStream({ sampleRate: 48000, channels: 1, encoding: 'float32' });
    let bytes = 0;
    const sub = stream.addListener('audioStreamBuffer', (buffer) => { bytes += buffer.data.byteLength; });
    try {
      await stream.start();
      await waitFor(() => bytes > 0, 'PCM 缓冲');
      assertResult(stream.isStreaming, '流状态未启动');
      assertResult(stream.sampleRate === 48000 && stream.channels === 1, '实际 PCM 采样格式不符');
      return 'isStreaming=true，48000 Hz 单声道，缓冲 ' + bytes + ' 字节';
    } finally {
      sub.remove();
      if (stream.isStreaming) stream.stop();
      stream.release();
      await restorePlaybackAudioMode();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"配有麦克风的真机，退出其他录音用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「启动实时 PCM 采集」。"}</Text>
        <Text>{"2. 允许麦克风权限。代码使用 48000 Hz、单声道和 float32，订阅 PCM 缓冲后启动采集。isStreaming 为 true，收到至少一个非空 PCM 缓冲。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"启动实时 PCM 采集"}>
        <ActionButton
          label={"启动实时 PCM 采集"}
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
