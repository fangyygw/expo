import * as api from 'expo-audio';

import { Platform, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { localSample, sample } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "在索引 0 插入样例，列表长度变为 3。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const playlist = api.createAudioPlaylist({ sources: [sample, sample] });
    try {
      playlist.muted = true;
      playlist.insert(String(Platform.OS) === 'harmony' ? sample : { uri: await localSample() }, 0);
      assertResult(playlist.trackCount === 3, '插入后应为三条');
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
        <Text>{"1. 点击「在开头插入音轨」。"}</Text>
        <Text>{"2. 代码创建含两条内置样例的静音列表并执行指定操作。在索引 0 插入样例，列表长度变为 3。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"在开头插入音轨"}>
        <ActionButton
          label={"在开头插入音轨"}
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
