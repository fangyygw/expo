import { Panel, json } from '../../ui';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { loadSample, VideoCheck, waitFor } from '../fixture';

export default function PlaybackPropertiesCase() {
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>应用内置视频样例，播放器初始为静音。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 点击「运行检查」。</Text>
          <Text style={styles.specText}>2. 在 Result 中核对三个属性的事件和非法音量的处理。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            静音关闭、音量 0.25、倍速 2 的事件与读回值一致，鸿蒙另测越界音量拒绝。
          </Text>
        </View>
      </Panel>
      <VideoCheck
        expected="收到静音、音量和倍速事件，属性读回一致，鸿蒙还要拒绝越界音量并保留原值。"
        title="静音、音量和倍速"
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
  const events = { muted: false, volume: false, rate: false };
  const subscriptions = [
    player.addListener('mutedChange', ({ muted }) => {
      if (!muted) events.muted = true;
    }),
    player.addListener('volumeChange', ({ volume }) => {
      if (volume === 0.25) events.volume = true;
    }),
    player.addListener('playbackRateChange', ({ playbackRate }) => {
      if (playbackRate === 2) events.rate = true;
    }),
  ];
  try {
    player.muted = false;
    player.volume = 0.25;
    player.playbackRate = 2;
    await waitFor(
      () => events.muted && events.volume && events.rate,
      '播放属性变化事件未全部到达。'
    );
    // Only the Harmony adapter promises a synchronous range error.
    let rejected: boolean | undefined;
    if (String(Platform.OS) === 'harmony') {
      rejected = false;
      try {
        player.volume = -1;
      } catch (error) {
        rejected = error instanceof RangeError;
      }
    }
    const settings = {
      muted: player.muted,
      volume: player.volume,
      playbackRate: player.playbackRate,
    };
    if (rejected === false || settings.muted || settings.volume !== 0.25 || settings.playbackRate !== 2) {
      throw new Error(`属性读写或非法音量保护失败：${json({ rejected, ...settings })}`);
    }
    return json({ ...settings, events, invalidVolumeRejected: rejected });
  } finally {
    subscriptions.forEach((subscription) => subscription.remove());
    player.muted = true;
    player.volume = 1;
    player.playbackRate = 1;
  }
}
