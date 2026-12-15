import { Panel } from '../../ui';
import { StyleSheet, Text, View } from 'react-native';
import { loadSample, VideoCheck, waitFor } from '../fixture';

export default function PlaybackCase() {
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置约 3 秒的视频样例。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「运行检查」。</Text>
          <Text style={styles.specText}>2. 观察视频先播放再暂停，并检查最终停在约 1.5 秒。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            播放产生进度事件，暂停成功，绝对跳转到 1 秒后再相对前进 0.5 秒。
          </Text>
        </View>
      </Panel>
      <VideoCheck
        expected="播放时产生进度事件，暂停后可分别定位到 1 秒及 1.5 秒。"
        title="播放、暂停和跳转"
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
  await loadSample(player);
  let timeUpdates = 0;
  const subscription = player.addListener('timeUpdate', () => timeUpdates++);
  try {
    player.play();
    await waitFor(
      () => player.playing && player.currentTime > 0.25 && timeUpdates > 0,
      '播放进度或事件未到达。'
    );
    player.pause();
    await waitFor(() => !player.playing, '暂停未生效。');
    player.currentTime = 1;
    await waitFor(() => Math.abs(player.currentTime - 1) < 0.15, '绝对跳转未到达 1 秒。');
    player.seekBy(0.5);
    await waitFor(() => Math.abs(player.currentTime - 1.5) < 0.15, '相对跳转未到达 1.5 秒。');
    return `收到 ${timeUpdates} 次进度事件，暂停后定位到 ${player.currentTime.toFixed(2)} 秒。`;
  } finally {
    subscription.remove();
    player.pause();
  }
}
