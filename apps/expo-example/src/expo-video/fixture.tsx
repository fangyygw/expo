import { useEvent } from 'expo';
import { Asset } from 'expo-asset';
import { useVideoPlayer, VideoView } from 'expo-video';
import type { ComponentProps, Ref } from 'react';
import { StyleSheet, View } from 'react-native';

import { CaseResult, useCaseResult } from '@/src/registry';

import sample from '../../assets/live-photo/video.mp4';
import { ActionButton, DataRow, Note, Panel } from '../ui';

type Player = ReturnType<typeof useVideoPlayer>;

export function useCasePlayer() {
  return useVideoPlayer(null, (player) => {
    player.muted = true;
    player.timeUpdateEventInterval = 0.1;
  });
}

export async function waitFor(check: () => boolean, message: string) {
  const deadline = Date.now() + 10_000;
  while (!check()) {
    if (Date.now() >= deadline) throw new Error(message);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

export async function loadSource(player: Player, source: Parameters<Player['replaceAsync']>[0]) {
  await player.replaceAsync(source);
  await waitFor(
    () => player.status === 'readyToPlay' || player.status === 'error',
    '等待视频解码超时。'
  );
  if (player.status === 'error') throw new Error('视频解码失败，请查看播放器状态。');
}

export async function loadSample(player: Player) {
  player.pause();
  const { localUri } = await Asset.fromModule(sample).downloadAsync();
  if (!localUri) throw new Error('内置视频没有可读的本地 URI。');
  await loadSource(player, localUri);
}

type PreviewProps = Pick<
  ComponentProps<typeof VideoView>,
  | 'player'
  | 'contentFit'
  | 'nativeControls'
  | 'allowsPictureInPicture'
  | 'startsPictureInPictureAutomatically'
  | 'fullscreenOptions'
  | 'buttonOptions'
  | 'requiresLinearPlayback'
  | 'contentPosition'
  | 'onFirstFrameRender'
  | 'onFullscreenEnter'
  | 'onFullscreenExit'
  | 'onPictureInPictureStart'
  | 'onPictureInPictureStop'
> & { player: Player; viewRef?: Ref<VideoView>; videoKey?: string };

export function VideoPreview({ player, viewRef, videoKey, ...props }: PreviewProps) {
  const { status, error } = useEvent(player, 'statusChange', { status: player.status });
  const { currentTime } = useEvent(player, 'timeUpdate', {
    currentTime: player.currentTime,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: player.bufferedPosition,
  });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });

  return (
    <>
      <View style={styles.preview}>
        <VideoView
          key={videoKey}
          ref={viewRef}
          player={player}
          style={styles.video}
          contentFit="contain"
          {...props}
        />
      </View>
      <DataRow label="状态" value={`${status} · ${isPlaying ? '播放中' : '未播放'}`} />
      <DataRow
        label="进度 / 时长"
        value={`${currentTime.toFixed(2)} / ${Math.max(0, player.duration).toFixed(2)} 秒`}
      />
      {error && <Note>{error.message}</Note>}
    </>
  );
}

const styles = StyleSheet.create({
  preview: { height: 220, overflow: 'hidden', borderRadius: 12, backgroundColor: '#000000' },
  video: { width: '100%', height: '100%' },
});

type VideoCheckProps = {
  title: string;
  expected: string;
  verify: (player: Player) => Promise<string> | string;
};

export function VideoCheck({ title, expected, verify }: VideoCheckProps) {
  const player = useCasePlayer();
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="交互测试" title={title}>
        <VideoPreview player={player} />
        <ActionButton
          disabled={state.phase === 'running'}
          label="运行检查"
          onPress={() => void run(() => verify(player))}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
