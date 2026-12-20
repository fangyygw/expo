import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useCaseResult } from '../../registry';
import { ActionButton, DataRow, palette } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import {
  assertCondition,
  assertHarmonyGL,
  createTriangleResources,
  disposeTriangleResources,
  drawTriangle,
  type TriangleResources,
} from '../helpers';

export default function GLTriangleShaderCase() {
  const spec = glCases['F-01-003'];
  const { state, run } = useCaseResult();
  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const resourcesRef = useRef<TriangleResources | null>(null);
  const [contextId, setContextId] = useState(0);
  const [pipelineInfo, setPipelineInfo] = useState('等待 onContextCreate');
  const [drawCount, setDrawCount] = useState(0);

  useEffect(() => {
    return () => {
      disposeTriangleResources(glRef.current, resourcesRef.current);
      resourcesRef.current = null;
      glRef.current = null;
    };
  }, []);

  function handleContextCreate(gl: ExpoWebGLRenderingContext) {
    disposeTriangleResources(glRef.current, resourcesRef.current);
    glRef.current = gl;
    setContextId(gl.contextId);

    void run(() => {
      assertHarmonyGL();
      const built = createTriangleResources(gl);
      assertCondition(built.vertexCompiled, `顶点着色器编译失败：${built.infoLog}`);
      assertCondition(built.fragmentCompiled, `片元着色器编译失败：${built.infoLog}`);
      assertCondition(built.linked && built.resources !== null, `Program 链接失败：${built.infoLog}`);
      assertCondition(
        gl.isProgram(built.resources.program) && gl.isBuffer(built.resources.buffer),
        '着色器 Program 或顶点 Buffer 句柄无效。'
      );
      resourcesRef.current = built.resources;

      const drawError = drawTriangle(gl, built.resources);
      gl.endFrameEXP();
      assertCondition(drawError === gl.NO_ERROR, `drawArrays 后 gl.getError()=${drawError}。`);

      setDrawCount(1);
      setPipelineInfo(`编译/链接成功 · getError=0`);
      return `上下文 #${gl.contextId}（${gl.drawingBufferWidth}×${gl.drawingBufferHeight}）着色器编译与链接通过，RGB 三角形绘制成功（getError=0）。`;
    });
  }

  function redraw() {
    void run(() => {
      assertHarmonyGL();
      const gl = glRef.current;
      const resources = resourcesRef.current;
      assertCondition(gl !== null && resources !== null, '着色器管线尚未初始化完成。');
      const drawError = drawTriangle(gl, resources);
      gl.endFrameEXP();
      assertCondition(drawError === gl.NO_ERROR, `重绘后 gl.getError()=${drawError}。`);
      const nextCount = drawCount + 1;
      setDrawCount(nextCount);
      setPipelineInfo(`第 ${nextCount} 次绘制成功 · getError=0`);
      return `已重绘 RGB 三角形（累计 ${nextCount} 次），gl.getError()=0。`;
    });
  }

  return (
    <GLCaseLayout spec={spec} state={state} manual>
      <View style={styles.glHost}>
        <GLView onContextCreate={handleContextCreate} style={styles.glView} />
        <Text style={styles.glFoot}>
          {contextId > 0 ? `上下文 #${contextId} · ${pipelineInfo}` : '等待 onContextCreate 握手…'}
        </Text>
      </View>
      <DataRow label="着色器管线" value={pipelineInfo} />
      <DataRow label="绘制次数" value={drawCount} />
      <ActionButton
        label={spec.action}
        disabled={contextId === 0 || state.phase === 'running'}
        onPress={redraw}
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
    height: 220,
    overflow: 'hidden',
  },
  glFoot: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
