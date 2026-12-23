import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { localSample, waitFor } from '../fixtures';


const expected = "实际位置与 0.1 秒的差小于 0.08 秒。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const uri = await localSample();
    const playlist = api.createAudioPlaylist({ sources: [{ uri }, { uri }] });
    try {
      playlist.muted = true;
      playlist.play();
      await waitFor(() => playlist.isLoaded, '列表首项加载');
      playlist.pause();
      await playlist.seekTo(0.1);
      await waitFor(() => Math.abs(playlist.currentTime - 0.1) < 0.08, '列表定位');
      return JSON.stringify({ trackCount: playlist.trackCount, currentIndex: playlist.currentIndex, playing: playlist.playing, currentTime: playlist.currentTime });
    } finally {
      playlist.destroy();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「定位列表播放进度」。"}</Text>
        <Text>{"2. 代码创建含两条内置样例的静音列表并执行指定操作。实际位置与 0.1 秒的差小于 0.08 秒。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"定位列表播放进度"}>
        <ActionButton
          label={"定位列表播放进度"}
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
