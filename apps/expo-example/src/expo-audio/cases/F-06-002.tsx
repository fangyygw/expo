import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { requireMicrophone, restorePlaybackAudioMode, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "先收到非空 PCM 缓冲，停止后 isStreaming 为 false 且缓冲计数不再增长。";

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
      stream.stop();
      assertResult(!stream.isStreaming, '停止后 isStreaming 未置为 false');
      await new Promise((resolve) => setTimeout(resolve, 150));
      const settledBytes = bytes;
      await new Promise((resolve) => setTimeout(resolve, 300));
      assertResult(!stream.isStreaming && bytes === settledBytes, '停止后仍有新 PCM 缓冲到达');
      return 'isStreaming=false，缓冲字节计数保持 ' + settledBytes;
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
        <Text>{"1. 点击「停止实时 PCM 采集」。"}</Text>
        <Text>{"2. 允许麦克风权限。代码使用 48000 Hz、单声道和 float32，订阅 PCM 缓冲后启动采集。先收到非空 PCM 缓冲，停止后 isStreaming 为 false 且缓冲计数不再增长。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"停止实时 PCM 采集"}>
        <ActionButton
          label={"停止实时 PCM 采集"}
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
