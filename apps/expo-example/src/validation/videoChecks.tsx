import { createVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { useSyncExternalStore } from 'react';
import { loadSample } from '../expo-video/fixture';

let active: VideoPlayer | null = null;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const snapshot = () => active;
function show(player: VideoPlayer | null) {
  active = player;
  listeners.forEach((fn) => fn());
}

// HarmonyOS AVPlayer requires a real XComponent surface before it can prepare.
export function VerificationVideo() {
  const player = useSyncExternalStore(subscribe, snapshot);
  return player ? (
    <VideoView player={player} nativeControls={false} style={{ width: 160, height: 120 }} />
  ) : null;
}

async function thumbnails(player: VideoPlayer) {
  await loadSample(player);
  const frames = await player.generateThumbnailsAsync([0, 1], { maxWidth: 160, maxHeight: 120 });
  try {
    if (
      frames.length !== 2 ||
      !frames.every(
        (frame, i) => frame.width === 160 && frame.height === 120 && frame.requestedTime === i
      )
    )
      throw new Error('缩略图未按比例缩放到 160 × 120');
  } finally {
    frames.forEach((frame) => frame.release());
  }
  let rejected = false;
  try {
    const invalid = await player.generateThumbnailsAsync(0, { maxWidth: 0 });
    invalid.forEach((frame) => frame.release());
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error('未拒绝非法缩略图宽度');
  return '缩略图尺寸、时间和异常边界通过';
}
const cases: [string, string, (player: VideoPlayer) => Promise<string>][] = [
  ['F-01-001', '加载本地视频', (p) => require('../expo-video/cases/F-01-001').verify(p)],
  ['F-01-003', '异常源恢复', (p) => require('../expo-video/cases/F-01-003').verify(p)],
  ['F-02-001', '进度、暂停和跳转', (p) => require('../expo-video/cases/F-02-001').verify(p)],
  ['F-02-002', '循环、结束和重播', (p) => require('../expo-video/cases/F-02-002').verify(p)],
  ['F-02-004', '音轨发现与切源清理', (p) => require('../expo-video/cases/F-02-004').verify(p)],
  ['F-02-003', '播放属性与异常边界', (p) => require('../expo-video/cases/F-02-003').verify(p)],
  ['F-04-001', '缩略图尺寸和释放', thumbnails],
];
export const videoChecks = cases.map(([code, name, verify]) => ({
  key: 'expo-video',
  code,
  item: {
    name,
    expected: '在原生视频表面使用本地样例验证播放器行为',
    run: async () => {
      const player = createVideoPlayer(null);
      try {
        player.muted = true;
        player.timeUpdateEventInterval = 0.1;
        show(player);
        await new Promise((resolve) => setTimeout(resolve, 250));
        return await verify(player);
      } finally {
        show(null);
        player.release();
      }
    },
  },
}));
