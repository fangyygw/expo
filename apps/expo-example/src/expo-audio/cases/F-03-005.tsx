import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = "playbackRate 两次分别回读 1.25 和 1。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const player = api.createAudioPlayer(sample);
    try {
      player.muted = true;
      player.loop = true;
      await waitFor(() => player.isLoaded, '加载内置音轨');
      player.setPlaybackRate(1.25);
      await waitFor(() => player.playbackRate === 1.25, '回读 1.25 倍');
      player.setPlaybackRate(1, 'medium');
      await waitFor(() => player.playbackRate === 1, '回读 1 倍');
      return 'playbackRate=1.25 → 1';
    } finally {
      player.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「调整播放速率」。"}</Text>
        <Text>{"2. 对已加载音轨先设 1.25 倍，再使用 medium 音高校正设 1 倍。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"调整播放速率"}>
        <ActionButton
          label={"调整播放速率"}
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
