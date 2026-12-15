import type { VideoPlayer } from 'expo-video';
import { Panel, Note } from '../../ui';
import { loadSample, VideoCheck } from '../fixture';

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
    const first = player.availableAudioTracks[0];
    if (!first?.id || !first.label || !first.language || !loads || available !== loads)
      throw new Error('未取得样例音轨或轨道事件');
    if (player.audioTrack?.id !== first.id) throw new Error('当前音轨与样例音轨不一致');
    player.audioTrack = first;
    if (player.availableSubtitleTracks.length || player.subtitleTrack !== null)
      throw new Error('无字幕源报告了字幕');
    let rejected = false;
    try {
      player.subtitleTrack = { id: 'invalid', label: 'invalid', language: 'und' };
    } catch {
      rejected = true;
    }
    if (!rejected) throw new Error('无效字幕轨道未被拒绝');
    await player.replaceAsync(null);
    if (player.audioTrack || player.availableAudioTracks.length || available !== 0)
      throw new Error('清空视频后音轨没有释放');
    return '本地音轨与事件一致，无效字幕轨道已拒绝，清空后轨道列表为空';
  } finally {
    source.remove();
    tracks.remove();
  }
}

export default function TrackCheck() {
  return (
    <>
      <Panel eyebrow="用例说明">
        <Note>内置样例有音轨且无字幕。运行后检查轨道回调，再清空视频源，验证没有沿用旧轨道。</Note>
      </Panel>
      <VideoCheck
        title="媒体轨道与切源清理"
        expected="音轨 ID 在事件和属性中一致，清空视频源后不残留旧轨道。"
        verify={verify}
      />
    </>
  );
}
