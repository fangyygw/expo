import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

import { assertResult } from '../../validation/publicTypes';

const expected = "条目数为 0，playing 为 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const playlist = api.createAudioPlaylist({ sources: [] });
    try {
      assertResult(playlist.trackCount === 0 && !playlist.playing, '空列表状态异常');
      return 'trackCount=0，playing=false';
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
        <Text>{"1. 点击「创建空播放列表」。"}</Text>
        <Text>{"2. 使用空 sources 创建列表，读取条目数和播放状态后销毁。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"创建空播放列表"}>
        <ActionButton
          label={"创建空播放列表"}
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
