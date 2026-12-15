import { File } from 'expo-file-system';
import { GLView } from 'expo-gl';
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
  try {
    const framebuffer = gl.createFramebuffer();
    const color = gl.createRenderbuffer();
    check(framebuffer && color, '创建帧缓冲失败');
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.bindRenderbuffer(gl.RENDERBUFFER, color);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA4, 256, 256);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    check(gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE, '帧缓冲未完成');
    gl.viewport(0, 0, 256, 256);
    gl.clearColor(0, 0, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, 256, 64);
    gl.clearColor(1, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.SCISSOR_TEST);
    const probe = new Uint8Array(4);
    gl.readPixels(127, 63, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe);
    check(probe.join(',') === '255,0,0,255', '未读到红色参考像素');
    gl.readPixels(127, 64, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe);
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
      check(gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) === null, '读取绑定未恢复');
      // EXGL wraps a binding in a new JS object on each getParameter call.
      const draw = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
      check(draw && 'id' in framebuffer && draw.id === framebuffer.id, '绘制帧缓冲绑定改变');
      check(gl.getParameter(gl.PACK_ALIGNMENT) === alignment, '像素行对齐方式未恢复');
      check(gl.getError() === gl.NO_ERROR, '截图后 GL 状态异常');
      return result.localUri;
    };
    const red = await pixel(await snapshot(63, 1), 0, 0);
    const blue = await pixel(await snapshot(64, 1), 0, 0);
    check(red !== blue, '两个独立参考像素编码后意外相同');
    const frame = await snapshot(0, 256);
    check((await pixel(frame, 0, 0)) === blue, '顶部像素错误');
    check((await pixel(frame, 255, 191)) === blue, '首分块尾像素错误');
    check((await pixel(frame, 0, 192)) === red, '第二分块首像素错误');
    check((await pixel(frame, 255, 255)) === red, '底部像素错误');
    const flipped = await snapshot(0, 256, true);
    check((await pixel(flipped, 255, 63)) === red, '翻转后红色区域末行错误');
    check((await pixel(flipped, 0, 64)) === blue, '翻转后蓝色区域首行错误');
    gl.deleteFramebuffer(framebuffer);
    gl.deleteRenderbuffer(color);
    return '256 × 256 PNG 文件尺寸、跨块边界、正反方向六处像素及读写绑定均正确';
  } finally {
    try {
      for (const file of files) if (file.exists) file.delete();
    } finally {
      await GLView.destroyContextAsync(gl);
    }
  }
}
