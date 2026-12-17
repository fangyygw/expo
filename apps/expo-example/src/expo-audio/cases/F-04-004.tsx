import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "清空后列表为 0 条。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const playlist = api.createAudioPlaylist({ sources: [sample, sample] });
    try {
      playlist.muted = true;
      playlist.clear();
      assertResult(playlist.trackCount === 0, '清空后仍有音轨');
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
        <Text>{"1. 点击「清空列表」。"}</Text>
        <Text>{"2. 代码创建含两条内置样例的静音列表并执行指定操作。清空后列表为 0 条。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"清空列表"}>
        <ActionButton
          label={"清空列表"}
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
