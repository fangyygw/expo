import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "isLoaded=true，duration 大于 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const player = api.createAudioPlayer(null);
    try {
      player.muted = true;
      player.loop = true;

      assertResult(!player.isLoaded, '空播放器已加载');
      player.replace(sample);
      await waitFor(() => player.isLoaded && player.duration > 0, '加载替换音轨');
      return 'duration=' + player.duration;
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
        <Text>{"1. 点击「替换音源」。"}</Text>
        <Text>{"2. 从 null 音源替换为内置视频音轨，等待加载。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"替换音源"}>
        <ActionButton
          label={"替换音源"}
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
