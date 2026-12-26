import { requireNativeModule } from 'expo-modules-core';
import { TurboModuleRegistry, type TurboModule } from 'react-native';
import type { ExpoWebGLRenderingContext, GLSnapshot, SnapshotOptions } from './GLView.types';

interface Bridge extends TurboModule {
  gl(action: 'create', surfaceId: string): { id: number; context: object; installOnUI: () => void };
  gl(action: 'destroy', context: object): boolean;
  gl(
    action: 'readFrame',
    request: NonNullable<SnapshotOptions['rect']> & { context: object; flip: boolean }
  ): () => string;
}
const bridge = TurboModuleRegistry.getEnforcing<Bridge>('ExpoModulesCore');
const nativeGL = requireNativeModule<{
  beginFrame(width: number, height: number): Promise<number>;
  appendFrame(frame: number, chunk: string): Promise<void>;
  discardFrame(frame: number): Promise<void>;
  saveFrame(
    frame: number,
    options: Pick<SnapshotOptions, 'format' | 'compress'>
  ): Promise<{ uri: string; width: number; height: number }>;
}>('ExpoGL');
const contexts = new Map<number, { handle: object; onscreen: boolean }>();

type PreviewFrame = { width: number; height: number; rgba: string };
type CameraReader = () => Promise<PreviewFrame>;
const streams = new Map<string, () => void>();

async function createCameraTextureAsync(id: number, tag: number) {
  const registry = globalThis as typeof globalThis & {
    __expoCameraReaders?: Map<number, CameraReader>;
    __EXGLContexts?: Record<string, ExpoWebGLRenderingContext>;
  };
  const gl = registry.__EXGLContexts?.[String(id)];
  const read = registry.__expoCameraReaders?.get(tag);
  if (!gl || !read) throw new Error('Expected a mounted CameraView and a live GL context');
  const texture = gl.createTexture();
  if (!texture) throw new Error('Unable to allocate camera texture');
  const exglObjId = (texture as WebGLTexture & { id: number }).id;
  const key = id + ':' + exglObjId;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    if (!streams.delete(key)) return;
    clearTimeout(timer);
    gl.deleteTexture(texture);
  };
  streams.set(key, stop);
  async function update() {
    if (registry.__expoCameraReaders?.get(tag) !== read) return stop();
    const frame = await read!();
    if (streams.get(key) !== stop) return;
    const binary = atob(frame.rgba);
    if (binary.length !== frame.width * frame.height * 4)
      throw new Error('Invalid RGBA preview size');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    const previous = gl!.getParameter(gl!.TEXTURE_BINDING_2D);
    try {
      gl!.bindTexture(gl!.TEXTURE_2D, texture);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
      gl!.texImage2D(
        gl!.TEXTURE_2D,
        0,
        gl!.RGBA,
        frame.width,
        frame.height,
        0,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        bytes
      );
    } finally {
      gl!.bindTexture(gl!.TEXTURE_2D, previous);
    }
  }
  function schedule() {
    if (streams.get(key) !== stop) return;
    timer = setTimeout(() => {
      void update()
        .catch(() => {
          if (!registry.__expoCameraReaders?.has(tag)) stop();
        })
        .finally(schedule);
    }, 100);
  }
  try {
    await update();
    if (streams.get(key) !== stop) throw new Error('Camera texture was released');
    schedule();
    return { exglObjId };
  } catch (error) {
    stop();
    throw error;
  }
}

function createSurface(surfaceId: string, worklets = false) {
  const { id, context, installOnUI } = bridge.gl('create', surfaceId);
  if (
    !(
      globalThis as typeof globalThis & {
        __EXGLContexts?: Record<string, ExpoWebGLRenderingContext>;
      }
    ).__EXGLContexts?.[String(id)]
  ) {
    bridge.gl('destroy', context);
    throw new Error('Expo GL did not initialize WebGL bindings');
  }
  if (worklets) {
    try {
      const { executeOnUIRuntimeSync } = require('react-native-reanimated');
      executeOnUIRuntimeSync(() => {
        'worklet';
        installOnUI();
      })();
    } catch (error) {
      delete (globalThis as typeof globalThis & { __EXGLContexts?: Record<string, unknown> })
        .__EXGLContexts?.[String(id)];
      bridge.gl('destroy', context);
      throw error;
    }
  }
  contexts.set(id, { handle: context, onscreen: surfaceId.length > 0 });
  return id;
}
const bindings = {
  createCameraTextureAsync,
  async destroyObjectAsync(objectId: number, contextId?: number) {
    const stop =
      contextId == null
        ? [...streams].find(([key]) => key.endsWith(':' + objectId))?.[1]
        : streams.get(contextId + ':' + objectId);
    if (!stop) return false;
    stop();
    return true;
  },
  createSurface,
  createContextAsync(worklets?: boolean) {
    const exglCtxId = createSurface('', worklets === true);
    return Promise.resolve({ exglCtxId });
  },
  async destroyContextAsync(id: number) {
    const context = contexts.get(id);
    if (!context) return false;
    for (const [key, stop] of streams) if (key.startsWith(id + ':')) stop();
    contexts.delete(id);
    return bridge.gl('destroy', context.handle);
  },
  async takeSnapshotAsync(id: number, options: SnapshotOptions = {}): Promise<GLSnapshot> {
    const gl = (
      globalThis as typeof globalThis & {
        __EXGLContexts?: Record<string, ExpoWebGLRenderingContext>;
      }
    ).__EXGLContexts?.[String(id)] as ExpoWebGLRenderingContext | undefined;
    const context = contexts.get(id);
    if (!gl || !context) throw new Error('Missing GL context');
    const { x, y, width, height } = options.rect ?? {
      x: 0,
      y: 0,
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
    };
    if (
      ![x, y, width, height].every(Number.isSafeInteger) ||
      x < 0 ||
      y < 0 ||
      width <= 0 ||
      height <= 0 ||
      width * height > 16777216
    )
      throw new RangeError('Invalid snapshot bounds');
    if (
      options.compress !== undefined &&
      (!Number.isFinite(options.compress) || options.compress < 0 || options.compress > 1)
    )
      throw new RangeError('Invalid snapshot compression');
    if (options.format !== undefined && !['jpeg', 'png', 'webp'].includes(options.format))
      throw new TypeError('Invalid snapshot format');
    const original = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    const bind = options.framebuffer !== undefined || context.onscreen;
    let nextChunk: () => string;
    try {
      if (bind) gl.bindFramebuffer(gl.READ_FRAMEBUFFER, options.framebuffer ?? null);
      nextChunk = bridge.gl('readFrame', {
        x,
        y,
        width,
        height,
        flip: options.flip ?? false,
        context: context.handle,
      });
    } finally {
      if (bind) gl.bindFramebuffer(gl.READ_FRAMEBUFFER, original);
    }
    const frame = await nativeGL.beginFrame(width, height);
    try {
      for (let chunk = nextChunk(); chunk; chunk = nextChunk()) {
        await nativeGL.appendFrame(frame, chunk);
      }
      const result = await nativeGL.saveFrame(frame, {
        format: options.format,
        compress: options.compress,
      });
      return { ...result, localUri: result.uri };
    } finally {
      await nativeGL.discardFrame(frame);
    }
  },
};

Object.assign(nativeGL, bindings);
export default bindings;
