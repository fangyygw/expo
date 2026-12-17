import { Text } from 'react-native';
import * as API from 'expo-video';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { Asset } from 'expo-asset';
import sample from '../../../assets/live-photo/video.mp4';
import { waitFor } from '../fixture';

const expected = '替换源后播放器进入 readyToPlay，视频时长大于 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const player = API.createVideoPlayer(null);
    try {
      const { localUri } = await Asset.fromModule(sample).downloadAsync();
      assertResult(localUri, '未取得内置视频 URI。');
      player.replace(localUri, true);
      await waitFor(() => player.status === 'readyToPlay' || player.status === 'error', '等待新视频源超时。');
      assertResult(player.status === 'readyToPlay' && player.duration > 0, '新视频源未成功解码。');
      return '视频时长 ' + player.duration + ' 秒';
    } finally {
      player.release();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>具备原生视频解码能力，应用已内置视频样例。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「VideoPlayer.replace」，页面自动使用应用内置视频替换空视频源，等待解码后读取时长。</Text>
        <Text>2. 在 Result 中核对：替换源后播放器进入 readyToPlay，视频时长大于 0。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="VideoPlayer.replace">
        <ActionButton
          label="VideoPlayer.replace"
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
