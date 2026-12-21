import { installOnUIRuntime } from 'expo-modules-core';
import { Image, type ImageRef } from 'expo-image';
import { Platform } from 'react-native';
import * as Worklets from 'react-native-worklets';
import { createVideoPlayer } from 'expo-video';

type Registry = { expo: { SharedObject: { __resolveInWorklet(id: number): ImageRef } } };

type GenericSharedObject = {
  __expo_shared_object_id__: number;
  __expo_ui_shared_object__?: boolean;
};
type PackedGenericSharedObject = { objectId: number };

let genericSerializerRegistered = false;

function ensureGenericSharedObjectSerializer() {
  if (genericSerializerRegistered || String(Platform.OS) === 'harmony') {
    return;
  }
  if (typeof Worklets.registerCustomSerializable !== 'function') {
    return;
  }
  genericSerializerRegistered = true;
  Worklets.registerCustomSerializable<GenericSharedObject, PackedGenericSharedObject>({
    name: 'ExpoDemoGenericSharedObject',
    determine: (value: unknown): value is GenericSharedObject => {
      'worklet';
      if (value == null || typeof value !== 'object') {
        return false;
      }
      const candidate = value as Partial<GenericSharedObject>;
      return (
        candidate.__expo_ui_shared_object__ !== true &&
        typeof candidate.__expo_shared_object_id__ === 'number' &&
        candidate.__expo_shared_object_id__ > 0
      );
    },
    pack: (value) => {
      'worklet';
      return { objectId: value.__expo_shared_object_id__ };
    },
    unpack: (packed) => {
      'worklet';
      return (globalThis as unknown as Registry).expo.SharedObject.__resolveInWorklet(
        packed.objectId
      ) as unknown as GenericSharedObject;
    },
  });
}

export async function verifyUIRefs() {
  const worklets = Worklets as typeof Worklets & { getUIRuntimeHolder?: () => object };
  const holder = worklets.getUIRuntimeHolder?.() ?? worklets;
  installOnUIRuntime(holder);
  installOnUIRuntime(holder);
  ensureGenericSharedObjectSerializer();
  const image = await Image.loadAsync(require('../../assets/image/sample.png'));
  const id = (image as ImageRef & { __expo_shared_object_id__: number }).__expo_shared_object_id__;
  const isHarmony = String(Platform.OS) === 'harmony';
  const expectedW = image.width;
  const expectedH = image.height;
  if (!(expectedW > 0 && expectedH > 0)) {
    image.release();
    throw new Error(`图片尺寸异常：${expectedW}x${expectedH}`);
  }
  if (isHarmony && (expectedW !== 160 || expectedH !== 96)) {
    image.release();
    throw new Error(`HarmonyOS 图片尺寸异常：${expectedW}x${expectedH}`);
  }
  const inspect = Worklets.executeOnUIRuntimeSync(
    (ref: ImageRef, id: number, harmony: boolean, w: number, h: number) => {
      'worklet';
      const native = (globalThis as unknown as Registry).expo.SharedObject.__resolveInWorklet(id);
      if (harmony) {
        return (
          native === ref &&
          native.nativeRefType === 'image' &&
          ref.width === w &&
          ref.height === h
        );
      }
      return (
        (native as any)?.__expo_shared_object_id__ === id &&
        (ref as any)?.__expo_shared_object_id__ === id &&
        native.width === w &&
        native.height === h &&
        ref.width === w &&
        ref.height === h
      );
    }
  );
  try {
    if (image.nativeRefType !== 'image') throw new Error('图片对象 nativeRefType 错误');
    if (!inspect(image, id, isHarmony, expectedW, expectedH)) {
      throw new Error('UI 图片对象未正确解析');
    }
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
      (target: { setPlaybackRate?: (rate: number) => void; playbackRate: number }) => {
        'worklet';
        if (typeof target.setPlaybackRate === 'function') target.setPlaybackRate(1.5);
        else (target as unknown as { playbackRate: number }).playbackRate = 1.5;
      }
    );
    changeRate(
      player as unknown as { setPlaybackRate?: (rate: number) => void; playbackRate: number }
    );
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
