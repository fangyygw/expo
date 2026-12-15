import { File } from 'expo-file-system';
import type { ExpoWebGLRenderingContext, SnapshotOptions } from 'expo-gl';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';
import { CaseConditionError } from '../registry';

export type HarmonyGLNativeModule = {
  createContextAsync?: () => Promise<{ exglCtxId: number }>;
  destroyContextAsync?: (exglCtxId: number) => Promise<boolean>;
  takeSnapshotAsync?: (exglCtxId: number, options?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  destroyObjectAsync?: (exglObjId: number) => Promise<boolean>;
  createCameraTextureAsync?: (exglCtxId: number, cameraViewTag: number) => Promise<{ exglObjId: number }>;
};

export type ClearColorPreset = {
  name: string;
  rgba: readonly [number, number, number];
};

export const CLEAR_COLOR_PRESETS: readonly ClearColorPreset[] = [
  { name: '深蓝', rgba: [0.05, 0.16, 0.38] },
  { name: '墨绿', rgba: [0.06, 0.34, 0.18] },
  { name: '绛紫', rgba: [0.34, 0.08, 0.32] },
  { name: '炭黑', rgba: [0.09, 0.09, 0.11] },
];

export type TriangleResources = {
  program: WebGLProgram;
  buffer: WebGLBuffer;
  posLoc: number;
  colorLoc: number;
};

export type TriangleBuildResult = {
  resources: TriangleResources | null;
  vertexCompiled: boolean;
  fragmentCompiled: boolean;
  linked: boolean;
  glError: number;
  infoLog: string;
};

const TRIANGLE_VS = `
attribute vec2 a_pos;
attribute vec3 a_color;
varying vec3 v_color;
void main() {
  v_color = a_color;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const TRIANGLE_FS = `
precision mediump float;
varying vec3 v_color;
void main() {
  gl_FragColor = vec4(v_color, 1.0);
}
`;

const TRIANGLE_VERTICES = new Float32Array([
  -0.65, -0.6, 1, 0, 0,
  0.65, -0.6, 0, 1, 0,
  0, 0.72, 0, 0, 1,
]);

export function getGLNativeModule(): HarmonyGLNativeModule | null {
  return requireOptionalNativeModule<HarmonyGLNativeModule>('ExpoGL');
}

export function assertHarmonyGL(): void {
  if (String(Platform.OS) !== 'harmony') {
    throw new CaseConditionError('此用例用于验证 HarmonyOS WebGL（expo-gl）实现。');
  }
}

export function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function waitMs(durationMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

function compileShader(
  gl: ExpoWebGLRenderingContext,
  type: number,
  source: string
): { shader: WebGLShader | null; ok: boolean; log: string } {
  const shader = gl.createShader(type);
  if (!shader) {
    return { shader: null, ok: false, log: 'createShader 返回 null' };
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  const ok = gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true;
  const log = ok ? 'ok' : String(gl.getShaderInfoLog(shader) ?? 'compile failed');
  return { shader, ok, log };
}

export function createTriangleResources(gl: ExpoWebGLRenderingContext): TriangleBuildResult {
  const vs = compileShader(gl, gl.VERTEX_SHADER, TRIANGLE_VS);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, TRIANGLE_FS);

  if (!vs.shader || !fs.shader || !vs.ok || !fs.ok) {
    if (vs.shader) gl.deleteShader(vs.shader);
    if (fs.shader) gl.deleteShader(fs.shader);
    return {
      resources: null,
      vertexCompiled: vs.ok,
      fragmentCompiled: fs.ok,
      linked: false,
      glError: gl.getError(),
      infoLog: `${vs.log} | ${fs.log}`,
    };
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs.shader);
    gl.deleteShader(fs.shader);
    return {
      resources: null,
      vertexCompiled: true,
      fragmentCompiled: true,
      linked: false,
      glError: gl.getError(),
      infoLog: 'createProgram 返回 null',
    };
  }

  gl.attachShader(program, vs.shader);
  gl.attachShader(program, fs.shader);
  gl.linkProgram(program);
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS) === true;
  const infoLog = linked ? 'ok' : String(gl.getProgramInfoLog(program) ?? 'link failed');

  gl.deleteShader(vs.shader);
  gl.deleteShader(fs.shader);

  if (!linked) {
    gl.deleteProgram(program);
    return {
      resources: null,
      vertexCompiled: true,
      fragmentCompiled: true,
      linked: false,
      glError: gl.getError(),
      infoLog,
    };
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return {
      resources: null,
      vertexCompiled: true,
      fragmentCompiled: true,
      linked: true,
      glError: gl.getError(),
      infoLog: 'createBuffer 返回 null',
    };
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, TRIANGLE_VERTICES, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  return {
    resources: {
      program,
      buffer,
      posLoc: gl.getAttribLocation(program, 'a_pos'),
      colorLoc: gl.getAttribLocation(program, 'a_color'),
    },
    vertexCompiled: true,
    fragmentCompiled: true,
    linked: true,
    glError: gl.getError(),
    infoLog: 'ok',
  };
}

export function drawTriangle(gl: ExpoWebGLRenderingContext, resources: TriangleResources): number {
  const stride = 5 * 4;
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.clearColor(0.07, 0.08, 0.11, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(resources.program);
  gl.bindBuffer(gl.ARRAY_BUFFER, resources.buffer);
  gl.enableVertexAttribArray(resources.posLoc);
  gl.vertexAttribPointer(resources.posLoc, 2, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(resources.colorLoc);
  gl.vertexAttribPointer(resources.colorLoc, 3, gl.FLOAT, false, stride, 2 * 4);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return gl.getError();
}

export function disposeTriangleResources(
  gl: ExpoWebGLRenderingContext | null,
  resources: TriangleResources | null
): void {
  if (!gl || !resources) {
    return;
  }
  try {
    gl.deleteBuffer(resources.buffer);
    gl.deleteProgram(resources.program);
  } catch {
    // Context may already be torn down on unmount.
  }
}

export function readPixelAt(
  gl: ExpoWebGLRenderingContext,
  x: number,
  y: number
): [number, number, number, number] {
  const pixels = new Uint8Array(4);
  gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  return [pixels[0] ?? 0, pixels[1] ?? 0, pixels[2] ?? 0, pixels[3] ?? 0];
}

export function isRgbaClose(
  actual: readonly [number, number, number, number],
  expected: readonly [number, number, number, number],
  tolerance = 2
): boolean {
  return expected.every((channel, index) => Math.abs((actual[index] ?? 0) - channel) <= tolerance);
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

export function detectImageFormat(bytes: Uint8Array): 'jpeg' | 'png' | 'webp' | 'unknown' {
  if (bytes.byteLength >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpeg';
  }
  if (bytes.byteLength >= 8 && PNG_SIGNATURE.every((value, index) => bytes[index] === value)) {
    return 'png';
  }
  if (
    bytes.byteLength >= 12
    && bytes[0] === 0x52
    && bytes[1] === 0x49
    && bytes[2] === 0x46
    && bytes[3] === 0x46
    && bytes[8] === 0x57
    && bytes[9] === 0x45
    && bytes[10] === 0x42
    && bytes[11] === 0x50
  ) {
    return 'webp';
  }
  return 'unknown';
}

export async function inspectSnapshotFile(
  localUri: string,
  expectedFormat: NonNullable<SnapshotOptions['format']>
): Promise<{ byteLength: number; detected: 'jpeg' | 'png' | 'webp' }> {
  assertCondition(localUri.startsWith('file://'), `无效快照文件 URI：${localUri}`);
  const file = new File(localUri);
  const bytes = await file.bytes();
  assertCondition(bytes.byteLength > 32, `快照文件过小（${bytes.byteLength} B）。`);
  const detected = detectImageFormat(bytes);
  assertCondition(detected !== 'unknown', `快照文件头未识别（前 4 字节：${Array.from(bytes.slice(0, 4)).join(',')}）。`);
  if (expectedFormat === 'webp') {
    assertCondition(
      detected === 'webp' || detected === 'png',
      `WebP 快照预期编码为 webp 或回退 png，实际为 ${detected}。`
    );
  } else {
    assertCondition(
      detected === expectedFormat,
      `快照格式不匹配：预期 ${expectedFormat}，实际文件头为 ${detected}。`
    );
  }
  return { byteLength: bytes.byteLength, detected };
}

export function deleteFileQuietly(uri: string | null | undefined): void {
  if (!uri || !uri.startsWith('file://')) {
    return;
  }
  try {
    new File(uri).delete();
  } catch {
    // Ignore cleanup errors for already-removed cache files.
  }
}
