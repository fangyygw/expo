import { Platform, Text } from 'react-native';
import * as API from 'expo-video';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = '释放播放器后，再调用 replaceAsync(null) 返回 Released media player 错误。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('此用例检查 HarmonyOS 播放器的释放行为。');
    }
    const player = API.createVideoPlayer(null);
    player.release();
    try {
      await player.replaceAsync(null);
    } catch (error) {
      if (error instanceof Error && error.message === 'Released media player') {
        return error.message;
      }
      throw error;
    }
    throw new Error('播放器在释放后仍接受替换源。');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>已安装包含 Expo Video 原生模块的 HarmonyOS 示例应用。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 点击「释放播放器」，页面会创建空播放器、释放它，再尝试替换视频源。</Text>
        <Text>2. 在 Result 中核对是否出现 Released media player 错误。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="释放独立播放器">
        <ActionButton
          label="释放播放器"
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
