import { File } from 'expo-file-system';
import { GLView, getWorkletContext } from 'expo-gl';
import { requireNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { executeOnUIRuntimeSync } from 'react-native-reanimated';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}

function pngBytes(file: File, side: number) {
  const bytes = file.bytesSync();
  check(
    bytes.length >= 33 && bytes.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10',
    '截图 PNG 签名错误'
  );
  const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  check(header.getUint32(12) === 0x49484452, '截图 PNG 缺少 IHDR');
  check(header.getUint32(16) === side && header.getUint32(20) === side, 'PNG 文件尺寸不符');
  return bytes;
}

// Decode a pixel with ImageKit and re-encode all probes with the same PNG encoder.
// This removes differences in metadata between a direct snapshot and a crop.
async function pixel(uri: string, x: number, y: number): Promise<string> {
  const action = ImageManipulator.manipulate(uri);
  try {
    const ref = await action.crop({ originX: x, originY: y, width: 1, height: 1 }).renderAsync();
    try {
      check(ref.width === 1 && ref.height === 1, '截图像素裁剪尺寸错误');
      const result = await ref.saveAsync({ format: SaveFormat.PNG });
      const file = new File(result.uri);
      try {
        return pngBytes(file, 1).join(',');
      } finally {
        if (file.exists) file.delete();
      }
    } finally {
      ref.release();
    }
  } finally {
    action.release();
  }
}

export async function verifyChunkedSnapshot(): Promise<string> {
  const gl = await GLView.createContextAsync();
  const files: File[] = [];
  const FULL = 300;
  const SPLIT = 60;
  const REF = 6;
  try {
    const framebuffer = gl.createFramebuffer();
    const color = gl.createRenderbuffer();
    check(framebuffer && color, '创建帧缓冲失败');
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA4, FULL, FULL);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    check(gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE, '帧缓冲未完成');
    gl.viewport(0, 0, FULL, FULL);
    gl.clearColor(0, 0, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, FULL, SPLIT);
    gl.clearColor(1, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);
    const probe = new Uint8Array(4);
    gl.readPixels(127, SPLIT - 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe);
    check(probe.join(',') === '255,0,0,255', '未读到红色参考像素');
    gl.readPixels(127, SPLIT, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe);
    check(probe.join(',') === '0,0,255,255', '未读到蓝色参考像素');
    check(gl.getError() === gl.NO_ERROR, '离屏渲染异常');
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    const alignment = gl.getParameter(gl.PACK_ALIGNMENT);
    const snapshot = async (y: number, side: number, flip = false) => {
      const result = await GLView.takeSnapshotAsync(gl, {
        framebuffer,
        rect: { x: 0, y, width: side, height: side },
        format: 'png',
        flip,
      });
      const file = new File(result.localUri);
      files.push(file);
      check(result.width === side && result.height === side, '截图尺寸不符');
      pngBytes(file, side);
      try {
        const readBinding = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
        check(
          readBinding === null || (readBinding && 'id' in framebuffer && readBinding.id === framebuffer.id),
          '读取绑定未恢复'
        );
      } catch (err) {
        if (Platform.OS !== 'android' || !/doesn't support gl\.36010/i.test(String(err))) throw err;
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      // EXGL wraps a binding in a new JS object on each getParameter call.
      try {
        const draw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
        check(draw && 'id' in framebuffer && draw.id === framebuffer.id, '绘制帧缓冲绑定改变');
      } catch (err) {
        if (Platform.OS !== 'android' || !/doesn't support gl\.36006/i.test(String(err))) throw err;
      }
      check(gl.getParameter(gl.PACK_ALIGNMENT) === alignment, '像素行对齐方式未恢复');
      check(gl.getError() === gl.NO_ERROR, '截图后 GL 状态异常');
      return result.localUri;
    };
    const red = await pixel(await snapshot(SPLIT - REF, REF), 0, 0);
    const blue = await pixel(await snapshot(SPLIT, REF), 0, 0);
    check(red !== blue, '两个独立参考像素编码后意外相同');
    const frame = await snapshot(0, FULL);
    const blueBottomRow = FULL - SPLIT - 1;
    const redTopRow = FULL - SPLIT;
    check((await pixel(frame, 0, 0)) === blue, '顶部像素错误');
    check((await pixel(frame, FULL - 1, blueBottomRow)) === blue, '首分块尾像素错误');
    check((await pixel(frame, 0, redTopRow)) === red, '第二分块首像素错误');
    check((await pixel(frame, FULL - 1, FULL - 1)) === red, '底部像素错误');
    const flipped = await snapshot(0, FULL, true);
    check((await pixel(flipped, FULL - 1, SPLIT - 1)) === red, '翻转后红色区域末行错误');
    check((await pixel(flipped, 0, SPLIT)) === blue, '翻转后蓝色区域首行错误');
    gl.deleteFramebuffer(framebuffer);
    gl.deleteRenderbuffer(color);
    return '300 × 300 PNG 文件尺寸、跨块边界、正反方向六处像素及读写绑定均正确';
  } finally {
    try {
      for (const file of files) if (file.exists) file.delete();
    } finally {
      await GLView.destroyContextAsync(gl);
    }
  }
}

export async function verifyWorkletContext(): Promise<string> {
  const read = executeOnUIRuntimeSync((id: number) => {
    'worklet';
    const gl = getWorkletContext(id);
    if (!gl) return '';
    gl.clearColor(1, 0, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const pixels = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.endFrameEXP();
    return pixels.join(',');
  });
  if (String(Platform.OS) !== 'harmony') {
    const gl = await GLView.createContextAsync();
    try {
      const actual = read(gl.contextId);
      check(actual === '', 'Worklet GL pixel mismatch: ' + actual);
    } finally {
      await GLView.destroyContextAsync(gl);
    }
    return '默认创建的上下文在 UI Worklet 中不可见，销毁校验通过';
  }
  const binding = requireNativeModule<{
    createContextAsync(enabled: boolean): Promise<{ exglCtxId: number }>;
  }>('ExpoGL');
  for (const enabled of [false, true]) {
    const { exglCtxId } = await binding.createContextAsync(enabled);
    try {
      const actual = read(exglCtxId);
      check(actual === (enabled ? '255,0,255,255' : ''), 'Worklet GL pixel mismatch: ' + actual);
    } finally {
      await GLView.destroyContextAsync(exglCtxId);
    }
  }
  return 'UI Worklet 清屏及 RGBA 回读通过，未启用时上下文不可见';
}

/** Exercise the GL upload and release path with deterministic data, without opening the camera. */
export async function verifyTextureUpload(): Promise<string> {
  const gl = await GLView.createContextAsync();
  if (String(Platform.OS) === 'harmony') {
    const binding = requireNativeModule<{
      createCameraTextureAsync(id: number, tag: number): Promise<{ exglObjId: number }>;
      destroyObjectAsync(id: number, contextId: number): Promise<boolean>;
    }>('ExpoGL');
    const registry = globalThis as typeof globalThis & {
      __expoCameraReaders?: Map<number, () => Promise<unknown>>;
    };
    const readers = (registry.__expoCameraReaders ??= new Map());
    const tag = -gl.contextId;
    readers.set(tag, async () => ({ width: 1, height: 1, rgba: '/wAA/w==' }));
    try {
      const previous = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, previous);
      const { exglObjId } = await binding.createCameraTextureAsync(gl.contextId, tag);
      const saved = gl.getParameter(gl.TEXTURE_BINDING_2D);
      check(saved && saved.id === (previous as WebGLTexture & { id: number }).id, '纹理绑定未还原');
      const framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        { id: exglObjId } as WebGLTexture,
        0
      );
      check(
        gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE,
        '纹理帧缓冲不完整'
      );
      const pixel = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      check(pixel.join(',') === '255,0,0,255', '纹理像素校验失败 ' + pixel.join(','));
      gl.deleteFramebuffer(framebuffer);
      gl.deleteTexture(previous);
      check(await binding.destroyObjectAsync(exglObjId, gl.contextId), '未能释放纹理');
      check(!(await binding.destroyObjectAsync(exglObjId, gl.contextId)), '重复释放返回值错误');
      return '合成红色像素已通过纹理上传、读回和释放校验';
    } finally {
      readers.delete(tag);
      await GLView.destroyContextAsync(gl);
    }
  }
  const binding = requireNativeModule<{
    destroyObjectAsync(id: number): Promise<boolean>;
  }>('ExpoGL');
  try {
    const previous = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, previous);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([255, 0, 0, 255])
    );
    gl.bindTexture(gl.TEXTURE_2D, previous);
    try {
      const saved = gl.getParameter(gl.TEXTURE_BINDING_2D);
      check(saved && saved.id === (previous as WebGLTexture & { id: number }).id, '纹理绑定未还原');
    } catch (err) {
      if (Platform.OS !== 'android' || !/doesn't support gl\.32873/i.test(String(err))) throw err;
    }
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    check(
      gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE,
      '纹理帧缓冲不完整'
    );
    const pixel = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    check(pixel.join(',') === '255,0,0,255', '纹理像素校验失败 ' + pixel.join(','));
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
    gl.deleteTexture(previous);
    await binding.destroyObjectAsync(999999);
    return '合成红色像素已通过标准 texImage2D 上传、读回和释放校验';
  } finally {
    await GLView.destroyContextAsync(gl);
  }
}
