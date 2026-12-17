import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = "两次实际位置与 0.1 秒的差均小于 0.08 秒。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const player = api.createAudioPlayer(sample);
    try {
      player.muted = true;
      player.loop = true;
      await waitFor(() => player.isLoaded, '加载内置音轨');
      await player.seekTo(0.1);
      await waitFor(() => Math.abs(player.currentTime - 0.1) < 0.08, '默认容差定位');
      const first = player.currentTime;
      await player.seekTo(0);
      await waitFor(() => player.currentTime < 0.06, '重置进度');
      await player.seekTo(0.1, 30, 30);
      await waitFor(() => Math.abs(player.currentTime - 0.1) < 0.08, '显式容差定位');
      return '默认=' + first + ' 秒，显式=' + player.currentTime + ' 秒';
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
        <Text>{"1. 点击「跳转至 0.1 秒」。"}</Text>
        <Text>{"2. 在静止音轨上依次使用默认容差和显式容差调用 seekTo。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"跳转至 0.1 秒"}>
        <ActionButton
          label={"跳转至 0.1 秒"}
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
