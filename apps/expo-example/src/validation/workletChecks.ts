import { installOnUIRuntime } from 'expo-modules-core';
import { Image, type ImageRef } from 'expo-image';
import * as Worklets from 'react-native-worklets';
import { createVideoPlayer } from 'expo-video';

type Registry = { expo: { SharedObject: { __resolveInWorklet(id: number): ImageRef } } };

export async function verifyUIRefs() {
  const worklets = Worklets as typeof Worklets & { getUIRuntimeHolder?: () => object };
  const holder = worklets.getUIRuntimeHolder?.() ?? worklets;
  installOnUIRuntime(holder);
  installOnUIRuntime(holder);
  const image = await Image.loadAsync(require('../../assets/image/sample.png'));
  const id = (image as ImageRef & { __expo_shared_object_id__: number }).__expo_shared_object_id__;
  const inspect = Worklets.executeOnUIRuntimeSync((ref: ImageRef, id: number) => {
    'worklet';
    const native = (globalThis as unknown as Registry).expo.SharedObject.__resolveInWorklet(id);
    return (
      native === ref && native.nativeRefType === 'image' && ref.width === 160 && ref.height === 96
    );
  });
  try {
    if (!inspect(image, id)) throw new Error('UI 图片对象未正确解析');
  } finally {
    image.release();
  }
  const released = Worklets.executeOnUIRuntimeSync((id: number) => {
    'worklet';
    try {
      (globalThis as unknown as Registry).expo.SharedObject.__resolveInWorklet(id);
      return false;
    } catch {
      return true;
    }
  });
  if (!released(id)) throw new Error('失效引用仍可读取');
  const player = createVideoPlayer(null);
  try {
    const changeRate = Worklets.executeOnUIRuntimeSync(
      (target: { setPlaybackRate(rate: number): void }) => {
        'worklet';
        target.setPlaybackRate(1.5);
      }
    );
    changeRate(player as unknown as { setPlaybackRate(rate: number): void });
    const deadline = Date.now() + 2000;
    while (player.playbackRate !== 1.5 && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    if (player.playbackRate !== 1.5) throw new Error('UI 播放器指令没有到达 RN 线程');
  } finally {
    player.release();
  }
  return 'UI 图片对象与释放检查通过，Worklet 播放速度指令已送达播放器。';
}
