import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = "playing 从 true 变为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const player = api.createAudioPlayer(sample);
    try {
      player.muted = true;
      player.loop = true;
      await waitFor(() => player.isLoaded, '加载内置音轨');
      player.play();
      await waitFor(() => player.playing, '开始播放');
      player.pause();
      await waitFor(() => !player.playing, '暂停');
      return 'playing=true → false';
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
        <Text>{"1. 点击「暂停音轨」。"}</Text>
        <Text>{"2. 先静音播放，确认 playing 为 true，再暂停。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"暂停音轨"}>
        <ActionButton
          label={"暂停音轨"}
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
