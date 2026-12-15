import { Panel, json } from '../../ui';
import { StyleSheet, Text, View } from 'react-native';
import { loadSample, VideoCheck } from '../fixture';

export default function LocalSourceCase() {
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置视频样例，当前页面已挂载视频视图。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「运行检查」，等待本地视频加载。</Text>
          <Text style={styles.specText}>2. 在 Result 中核对 sourceLoad 次数、时长和轨道尺寸。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            sourceLoad 触发一次，时长约 3 秒，视频轨道为 640 × 480。
          </Text>
        </View>
      </Panel>
      <VideoCheck
        expected="sourceLoad 触发一次，时长接近 3 秒，视频轨道尺寸为 640 × 480。"
        title="本地视频信息"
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
  let sourceLoads = 0;
  const subscription = player.addListener('sourceLoad', () => sourceLoads++);
  try {
    await loadSample(player);
    const { duration, videoTrack } = player;
    const size = videoTrack?.size;
    if (
      Math.abs(duration - 3) > 0.2 ||
      size?.width !== 640 ||
      size.height !== 480 ||
      sourceLoads !== 1
    ) {
      throw new Error(`本地样例信息与预期不符：${json({ duration, size, sourceLoads })}`);
    }
    return json({ duration, size, sourceLoads });
  } finally {
    subscription.remove();
  }
}
