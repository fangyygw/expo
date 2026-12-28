import { Text } from 'react-native';
import * as API from 'expo-video';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '空视频源可以创建独立播放器，并读取播放器的初始状态。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const player = API.createVideoPlayer(null);
    try {
      assertResult(player.status === 'idle' && !player.playing, '空播放器应处于 idle。');
      return player.status;
    } finally {
      player.release();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已安装 Expo Video 原生模块。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「createVideoPlayer」，页面自动用 null 源创建播放器，读取 status 和 playing 后自动释放。</Text>
        <Text>2. 在 Result 中核对：空视频源可以创建独立播放器，并读取播放器的初始状态。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="createVideoPlayer">
        <ActionButton
          label="createVideoPlayer"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
