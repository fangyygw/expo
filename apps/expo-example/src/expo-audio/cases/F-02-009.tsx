import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = "关闭前 playing 为 true，关闭后为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const player = api.createAudioPlayer(sample);
    player.muted = true;
    player.loop = true;
    try {
      await waitFor(() => player.isLoaded, '加载内置音轨');
      player.play();
      await waitFor(() => player.playing, '开始播放');
      await api.setIsAudioActiveAsync(false);
      await waitFor(() => !player.playing, '关闭后的暂停');
      return '关闭前 playing=true，关闭后 playing=false';
    } finally {
      player.remove();
      await api.setIsAudioActiveAsync(true);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"结束其他音频 Demo 后运行，此开关影响整个测试应用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「切换全局音频状态」。"}</Text>
        <Text>{"2. 静音播放样例，再关闭音频并观察 playing，随后恢复全局开关。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"切换全局音频状态"}>
        <ActionButton
          label={"切换全局音频状态"}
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
