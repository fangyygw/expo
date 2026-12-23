import type { VideoPlayer } from 'expo-video';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Panel, palette } from '../../ui';
import { loadSample, VideoCheck, waitFor } from '../fixture';

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});

export async function verify(player: VideoPlayer) {
  let loads = 0;
  let available = 0;
  const source = player.addListener('sourceLoad', (e) => {
    loads = e.availableAudioTracks.length;
  });
  const tracks = player.addListener('availableAudioTracksChange', (e) => {
    available = e.availableAudioTracks.length;
  });
  try {
    await loadSample(player);
    await waitFor(() => loads > 0 && available === loads, '未取得样例音轨或轨道事件');
    const first = player.availableAudioTracks[0];
    if (!first || typeof first.label !== 'string' || typeof first.language !== 'string') {
      throw new Error('样例音轨元数据不完整');
    }
    player.audioTrack = first;
    await waitFor(() => {
      const current = player.audioTrack;
      return !!current && (first.id != null
        ? current.id === first.id
        : current.label === first.label && current.language === first.language);
    }, '选中音轨与样例音轨不一致');
    if (player.availableSubtitleTracks.length || player.subtitleTrack !== null)
      throw new Error('无字幕源报告了字幕');
    let rejected = false;
    try {
      player.subtitleTrack = { id: 'invalid', label: 'invalid', language: 'und' };
    } catch {
      rejected = true;
    }
    if (!rejected && player.subtitleTrack != null) throw new Error('播放器接受了不存在的字幕轨道');
    await player.replaceAsync(null);
    const isHarmony = String(Platform.OS) === 'harmony';
    await waitFor(
      () =>
        player.availableAudioTracks.length === 0 &&
        available === 0 &&
        (!isHarmony || (!player.audioTrack && player.duration === 0 && player.status === 'idle')),
      '清空视频后音轨、时长或播放状态未复位'
    );
    return '本地音轨与事件一致，无效字幕轨道未生效，清空后轨道列表为空';
  } finally {
    source.remove();
    tracks.remove();
  }
}

export default function TrackCheck() {
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>使用应用内置视频。该样例有音轨，无字幕。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「运行检查」，用例会加载内置视频并验证音轨事件。</Text>
          <Text style={styles.text}>
            2. 用例会尝试选择不存在的字幕轨，再清空视频源。到 Result
            查看轨道事件、错误处理和清空结果。
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            • 当前音轨与音轨事件一致，字幕列表为空，无效字幕轨道被拒绝。
          </Text>
          <Text style={styles.text}>• 清空源后，当前音轨及可用列表均为空。</Text>
        </View>
      </Panel>
      <VideoCheck
        title="媒体轨道与切源清理"
        expected="事件与属性的音轨数量一致，能选中样例音轨，清空视频源后不残留旧轨道。"
        verify={verify}
      />
    </>
  );
}
