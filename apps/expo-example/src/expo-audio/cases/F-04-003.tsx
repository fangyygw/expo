import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "移除索引 0 后列表剩 1 条。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const playlist = api.createAudioPlaylist({ sources: [sample, sample] });
    try {
      playlist.muted = true;
      playlist.remove(0);
      assertResult(playlist.trackCount === 1, '移除后应为一条');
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
        <Text>{"1. 点击「移除队列首项」。"}</Text>
        <Text>{"2. 代码创建含两条内置样例的静音列表并执行指定操作。移除索引 0 后列表剩 1 条。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"移除队列首项"}>
        <ActionButton
          label={"移除队列首项"}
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
