import { Asset } from 'expo-asset';
import * as API from 'expo-video';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import sample from '../../../assets/live-photo/video.mp4';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { VideoPreview, waitFor } from '../fixture';

const expected = '使用 VideoPlayer.replace 替换空源后，播放器进入 readyToPlay 且视频时长大于 0。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [player] = useState(() => {
    const instance = API.createVideoPlayer(null);
    instance.muted = true;
    return instance;
  });

  useEffect(() => {
    return () => {
      player.release();
    };
  }, [player]);

  async function verify() {
    const logs: string[] = [];
    const { localUri } = await Asset.fromModule(sample).downloadAsync();
    assertResult(localUri, '未取得内置视频 URI。');
    logs.push(`1. 下载内置视频完成：${localUri}`);

    player.replace(localUri, true);
    logs.push('2. 已调用 player.replace(localUri, true)');

    await waitFor(
      () => player.status === 'readyToPlay' || player.status === 'error',
      '等待新视频源解码超时。'
    );
    assertResult(
      player.status === 'readyToPlay' && player.duration > 0,
      `新视频源未成功解码（status=${player.status}, duration=${player.duration}）。`
    );
    logs.push(
      `3. 解码就绪：status=${player.status}，duration=${player.duration.toFixed(2)} 秒`
    );
    return logs.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>具备原生视频解码能力，应用已内置视频样例，页面已挂载视频视图。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 点击「VideoPlayer.replace」，页面自动使用内置视频替换空源并等待解码。
          </Text>
          <Text style={styles.specText}>2. 在 Result 中核对状态流转与视频时长。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="VideoPlayer.replace">
        <VideoPreview player={player} nativeControls={false} />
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

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
