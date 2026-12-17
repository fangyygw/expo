import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "列表状态为 1 条、索引 0、未播放。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const playlist = api.useAudioPlaylist({ sources: [sample] });
  const status = api.useAudioPlaylistStatus(playlist);
  async function verify() {

    assertResult(status.trackCount === 1 && status.currentIndex === 0 && !status.playing, '列表状态不符');
    return JSON.stringify(status);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取 Hook 列表状态」。"}</Text>
        <Text>{"2. 页面挂载时创建 Hook 对象，按钮读取当前字段。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取 Hook 列表状态"}>
        <ActionButton
          label={"读取 Hook 列表状态"}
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
