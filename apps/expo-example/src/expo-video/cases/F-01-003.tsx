/* eslint-disable @stylistic/jsx-max-props-per-line */
import { Panel } from '../../ui';
import { StyleSheet, Text, View } from 'react-native';
import { loadSample, VideoCheck, waitFor } from '../fixture';

export default function SourceRecoveryCase() {
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置视频样例，当前页面已挂载视频视图。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「运行检查」。</Text>
          <Text style={styles.specText}>2. 查看 Result 中的非法源拒绝原因和本地样例恢复状态。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            非法协议被拒绝，加载内置视频后播放器恢复到 readyToPlay。
          </Text>
        </View>
      </Panel>
      <VideoCheck
        expected="非法源被拒绝，重新加载本地样例后播放器达到 readyToPlay。"
        title="异常源与恢复"
        verify={verify}
      />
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

export async function verify(player: import('expo-video').VideoPlayer) {
  let rejection: string | undefined;
  try {
    await player.replaceAsync('invalid://video');
  } catch (error) {
    rejection = error instanceof Error ? error.message : String(error);
  }
  if (rejection === undefined) {
    // Native players can accept the URL before reporting a decoder error.
    await waitFor(() => player.status === 'error', '非法源未报告加载错误。');
    rejection = 'status=error';
  }
  await loadSample(player);
  return `非法源拒绝：${rejection}\n本地样例已恢复：${player.status}`;
}
