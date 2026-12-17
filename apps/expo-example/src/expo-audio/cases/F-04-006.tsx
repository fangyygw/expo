import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = "先定位索引 1，再回到索引 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const playlist = api.createAudioPlaylist({ sources: [sample, sample] });
    try {
      playlist.muted = true;
      playlist.skipTo(1);
      await waitFor(() => playlist.currentIndex === 1, '定位第二首');
      playlist.previous();
      await waitFor(() => playlist.currentIndex === 0, '上一首');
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
        <Text>{"1. 点击「转到上一首」。"}</Text>
        <Text>{"2. 代码创建含两条内置样例的静音列表并执行指定操作。先定位索引 1，再回到索引 0。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"转到上一首"}>
        <ActionButton
          label={"转到上一首"}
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
