import { requireNativeModule } from 'expo-modules-core';
import { TurboModuleRegistry, type TurboModule } from 'react-native';
import type { ExpoWebGLRenderingContext, GLSnapshot, SnapshotOptions } from './GLView.types';

interface Bridge extends TurboModule {
  gl(action: 'create', surfaceId: string): { id: number; context: object };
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

function createSurface(surfaceId: string) {
  const { id, context } = bridge.gl('create', surfaceId);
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
  contexts.set(id, { handle: context, onscreen: surfaceId.length > 0 });
  return id;
}
export default {
  createSurface,
  async createContextAsync() {
    return { exglCtxId: createSurface('') };
  },
  async destroyContextAsync(id: number) {
    const context = contexts.get(id);
    if (!context) return false;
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
