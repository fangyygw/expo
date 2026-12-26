import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useCaseResult } from '../../registry';
import { ActionButton, DataRow, palette } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import {
  assertCondition,
  assertHarmonyGL,
  CLEAR_COLOR_PRESETS,
  isRgbaClose,
  readPixelAt,
} from '../helpers';

export default function GLContextAndClearCase() {
  const spec = glCases['F-01-002'];
  const { state, run } = useCaseResult();
  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const [contextId, setContextId] = useState<number>(0);
  const [viewport, setViewport] = useState<string>('等待 onContextCreate');
  const [colorIndex, setColorIndex] = useState<number>(0);

  function renderPreset(gl: ExpoWebGLRenderingContext, index: number): string {
    const preset = CLEAR_COLOR_PRESETS[index] ?? CLEAR_COLOR_PRESETS[0]!;
    const [r, g, b] = preset.rgba;
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    gl.clearColor(r, g, b, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const center = readPixelAt(gl, Math.floor(w / 2), Math.floor(h / 2));
    const expected: readonly [number, number, number, number] = [
      Math.round(r * 255),
      Math.round(g * 255),
      Math.round(b * 255),
      255,
    ];
    const glError = gl.getError();
    gl.endFrameEXP();
    assertCondition(glError === gl.NO_ERROR, `清屏后 gl.getError()=${glError}，预期 0。`);
    assertCondition(
      isRgbaClose(center, expected, 3),
      `清屏「${preset.name}」中心像素 rgba(${center.join(',')}) 与预期 rgba(${expected.join(',')}) 不一致。`
    );
    return `上下文 #${gl.contextId}（${w}×${h}）已清屏为「${preset.name}」rgba(${center.join(',')})，getError=0。`;
  }

  function handleContextCreate(gl: ExpoWebGLRenderingContext) {
    glRef.current = gl;
    setContextId(gl.contextId);
    setViewport(`${gl.drawingBufferWidth} × ${gl.drawingBufferHeight}`);
    void run(() => {
      assertHarmonyGL();
      assertCondition(typeof gl.contextId === 'number' && gl.contextId > 0, `无效 contextId：${String(gl.contextId)}`);
      assertCondition(
        gl.drawingBufferWidth > 0 && gl.drawingBufferHeight > 0,
        `无效视口尺寸：${gl.drawingBufferWidth}×${gl.drawingBufferHeight}`
      );
      return renderPreset(gl, 0);
    });
  }

  function cycleClearColor() {
    void run(() => {
      assertHarmonyGL();
      const gl = glRef.current;
      assertCondition(gl !== null, 'GL 上下文尚未创建完成，请稍候。');
      const nextIndex = (colorIndex + 1) % CLEAR_COLOR_PRESETS.length;
      setColorIndex(nextIndex);
      return renderPreset(gl, nextIndex);
    });
  }

  const currentPreset = CLEAR_COLOR_PRESETS[colorIndex] ?? CLEAR_COLOR_PRESETS[0]!;

  return (
    <GLCaseLayout spec={spec} state={state} manual>
      <View style={styles.glHost}>
        <GLView msaaSamples={0} onContextCreate={handleContextCreate} style={styles.glView} />
        <Text style={styles.glFoot}>
          {contextId > 0 ? `上下文 #${contextId} · 视口 ${viewport}` : '等待 onContextCreate 握手…'}
        </Text>
      </View>
      <DataRow label="当前清屏色" value={currentPreset.name} />
      <DataRow label="视口尺寸" value={viewport} />
      <ActionButton
        label={`${spec.action}（当前：${currentPreset.name}）`}
        disabled={contextId === 0 || state.phase === 'running'}
        onPress={cycleClearColor}
      />
    </GLCaseLayout>
  );
}

const styles = StyleSheet.create({
  glHost: {
    gap: 6,
  },
  glView: {
    backgroundColor: '#101010',
    borderRadius: 12,
    height: 200,
    overflow: 'hidden',
  },
  glFoot: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
