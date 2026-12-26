import { GLView, getWorkletContext, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { executeOnUIRuntimeSync } from 'react-native-reanimated';
import { CaseConditionError, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import {
  assertCondition,
  assertHarmonyGL,
  CLEAR_COLOR_PRESETS,
  isRgbaClose,
} from '../helpers';

const clearAndReadInWorklet = (contextId: number, r: number, g: number, b: number): number[] => {
  'worklet';
  const gl = getWorkletContext(contextId);
  if (!gl) {
    return [-1];
  }
  gl.clearColor(r, g, b, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const pixels = new Uint8Array(4);
  gl.readPixels(
    Math.max(0, Math.floor(gl.drawingBufferWidth / 2)),
    Math.max(0, Math.floor(gl.drawingBufferHeight / 2)),
    1,
    1,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    pixels
  );
  gl.endFrameEXP();
  return [pixels[0] ?? 0, pixels[1] ?? 0, pixels[2] ?? 0, pixels[3] ?? 0];
};

export default function GLWorkletContextCase() {
  const spec = glCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [workletSupport, setWorkletSupport] = useState(true);
  const [contextId, setContextId] = useState(0);
  const [colorIndex, setColorIndex] = useState(0);
  const [lastDetail, setLastDetail] = useState('待执行');

  function handleContextCreate(gl: ExpoWebGLRenderingContext) {
    setContextId(gl.contextId);
    gl.clearColor(0.1, 0.1, 0.12, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.endFrameEXP();
  }

  function runWorkletTest() {
    void run(() => {
      assertHarmonyGL();
      assertCondition(contextId > 0, 'GLView 上下文尚未就绪，请稍候。');

      const preset = CLEAR_COLOR_PRESETS[colorIndex] ?? CLEAR_COLOR_PRESETS[0]!;
      const [r, g, b] = preset.rgba;
      let raw: number[];
      try {
        raw = executeOnUIRuntimeSync(clearAndReadInWorklet)(contextId, r, g, b);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes('Worklet runtime is not available')) {
          throw new CaseConditionError(`Worklet 运行时不可用：${message}`);
        }
        throw error;
      }

      if (!workletSupport) {
        assertCondition(
          raw.length === 1 && raw[0] === -1,
          `未开启 enableExperimentalWorkletSupport 时预期 getWorkletContext 返回 undefined，实际返回 ${JSON.stringify(raw)}。`
        );
        const text = `开关关闭时 getWorkletContext(#${contextId}) 返回 undefined（符合预期）。`;
        setLastDetail(text);
        return text;
      }

      assertCondition(
        raw.length === 4,
        `开启 worklet 支持后未在 worklet 线程取到上下文 #${contextId}（返回 ${JSON.stringify(raw)}）。`
      );
      const actual: [number, number, number, number] = [
        raw[0] ?? 0,
        raw[1] ?? 0,
        raw[2] ?? 0,
        raw[3] ?? 0,
      ];
      const expected: [number, number, number, number] = [
        Math.round(r * 255),
        Math.round(g * 255),
        Math.round(b * 255),
        255,
      ];
      assertCondition(
        isRgbaClose(actual, expected, 2),
        `worklet 线程读回 rgba(${actual.join(',')}) 与「${preset.name}」预期 rgba(${expected.join(',')}) 不一致。`
      );

      setColorIndex((colorIndex + 1) % CLEAR_COLOR_PRESETS.length);
      const text = `worklet 线程上下文 #${contextId} 清屏「${preset.name}」并读回 rgba(${actual.join(',')})，与预期一致。`;
      setLastDetail(text);
      return text;
    });
  }

  return (
    <GLCaseLayout spec={spec} state={state}>
      <View style={styles.glHost}>
        <GLView
          key={workletSupport ? 'worklet-on' : 'worklet-off'}
          msaaSamples={0}
          enableExperimentalWorkletSupport={workletSupport}
          onContextCreate={handleContextCreate}
          style={styles.glView}
        />
        <Text style={styles.glFoot}>
          {contextId > 0
            ? `上下文 #${contextId} · workletSupport=${String(workletSupport)}`
            : '等待 onContextCreate 握手…'}
        </Text>
      </View>

      <DataRow label="enableExperimentalWorkletSupport" value={workletSupport ? 'true（开启）' : 'false（关闭）'} />
      <DataRow label="最近结果" value={lastDetail} />

      <ActionRow>
        <ActionButton
          label={spec.action}
          disabled={contextId === 0 || state.phase === 'running'}
          onPress={runWorkletTest}
        />
        <ActionButton
          label={workletSupport ? '关闭 worklet 支持' : '开启 worklet 支持'}
          tone="secondary"
          disabled={state.phase === 'running'}
          onPress={() => {
            setContextId(0);
            setLastDetail('重建 GLView 中…');
            setWorkletSupport(prev => !prev);
          }}
        />
      </ActionRow>

      <Note>
        enableExperimentalWorkletSupport 仅在上下文创建期消费，切换该开关会通过变更 key 卸载并重新挂载 GLView。
      </Note>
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
    height: 180,
    overflow: 'hidden',
  },
  glFoot: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
