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
  isRgbaClose,
  readPixelAt,
} from '../helpers';

type PixelProbe = {
  name: string;
  rgba: readonly [number, number, number, number];
};

const PIXEL_PROBES: readonly PixelProbe[] = [
  { name: '纯红', rgba: [220, 30, 40, 255] },
  { name: '翠绿', rgba: [36, 180, 72, 255] },
  { name: '海蓝', rgba: [24, 112, 232, 255] },
  { name: '明青', rgba: [40, 200, 210, 255] },
];

export default function GLReadPixelsCase() {
  const spec = glCases['F-02-001'];
  const { state, run } = useCaseResult();
  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const [contextId, setContextId] = useState(0);
  const [lastSample, setLastSample] = useState('待执行');

  function handleContextCreate(gl: ExpoWebGLRenderingContext) {
    glRef.current = gl;
    setContextId(gl.contextId);
    gl.clearColor(0.12, 0.14, 0.18, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.endFrameEXP();
  }

  function execute() {
    void run(() => {
      assertHarmonyGL();
      const gl = glRef.current;
      assertCondition(gl !== null, 'GL 上下文尚未就绪，请等待画布初始化。');

      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      assertCondition(w >= 4 && h >= 4, `drawingBuffer 尺寸过小：${w}×${h}。`);

      const samplePoints: ReadonlyArray<readonly [number, number]> = [
        [Math.floor(w / 2), Math.floor(h / 2)],
        [1, 1],
        [w - 2, h - 2],
      ];

      const summary: string[] = [];
      for (const probe of PIXEL_PROBES) {
        const [r, g, b, a] = probe.rgba;
        gl.viewport(0, 0, w, h);
        gl.clearColor(r / 255, g / 255, b / 255, a / 255);
        gl.clear(gl.COLOR_BUFFER_BIT);

        let centerPixel: [number, number, number, number] = [0, 0, 0, 0];
        for (let i = 0; i < samplePoints.length; i += 1) {
          const [px, py] = samplePoints[i]!;
          const actual = readPixelAt(gl, px, py);
          if (i === 0) {
            centerPixel = actual;
          }
          assertCondition(
            isRgbaClose(actual, probe.rgba, 2),
            `${probe.name} @(${px},${py}) 回读 rgba(${actual.join(',')}) 与预期 rgba(${probe.rgba.join(',')}) 不一致。`
          );
        }

        const err = gl.getError();
        assertCondition(err === gl.NO_ERROR, `${probe.name} readPixels 后 gl.getError()=${err}。`);
        summary.push(`${probe.name}=rgba(${centerPixel.join(',')})`);
      }

      gl.endFrameEXP();
      const text = summary.join('；');
      setLastSample(text);
      return `${PIXEL_PROBES.length} 组清屏色 × ${samplePoints.length} 采样点全部吻合（@${w}×${h}）：${text}`;
    });
  }

  return (
    <GLCaseLayout spec={spec} state={state}>
      <View style={styles.glHost}>
        <GLView msaaSamples={0} onContextCreate={handleContextCreate} style={styles.glView} />
        <Text style={styles.glFoot}>
          {contextId > 0 ? `上下文 #${contextId} 就绪` : '等待 onContextCreate 握手…'}
        </Text>
      </View>
      <DataRow label="最近回读结果" value={lastSample} />
      <ActionButton
        label={spec.action}
        disabled={contextId === 0 || state.phase === 'running'}
        onPress={execute}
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
    height: 180,
    overflow: 'hidden',
  },
  glFoot: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
