import { GLView, type ExpoWebGLRenderingContext, type SnapshotOptions } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import {
  assertCondition,
  assertHarmonyGL,
  createTriangleResources,
  deleteFileQuietly,
  disposeTriangleResources,
  drawTriangle,
  inspectSnapshotFile,
  type TriangleResources,
} from '../helpers';

export default function GLSnapshotCase() {
  const spec = glCases['F-02-002'];
  const { state, run } = useCaseResult();
  const glViewRef = useRef<GLView | null>(null);
  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const resourcesRef = useRef<TriangleResources | null>(null);
  const previewUriRef = useRef<string | null>(null);

  const [contextId, setContextId] = useState(0);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [snapshotMeta, setSnapshotMeta] = useState('尚未截图');

  useEffect(() => {
    return () => {
      disposeTriangleResources(glRef.current, resourcesRef.current);
      resourcesRef.current = null;
      glRef.current = null;
      deleteFileQuietly(previewUriRef.current);
      previewUriRef.current = null;
    };
  }, []);

  function updatePreview(nextUri: string) {
    const previous = previewUriRef.current;
    previewUriRef.current = nextUri;
    setPreviewUri(nextUri);
    if (previous && previous !== nextUri) {
      deleteFileQuietly(previous);
    }
  }

  function handleContextCreate(gl: ExpoWebGLRenderingContext) {
    disposeTriangleResources(glRef.current, resourcesRef.current);
    glRef.current = gl;
    setContextId(gl.contextId);
    const built = createTriangleResources(gl);
    if (built.resources) {
      resourcesRef.current = built.resources;
      drawTriangle(gl, built.resources);
      gl.endFrameEXP();
    }
  }

  async function captureSingle(
    format: NonNullable<SnapshotOptions['format']>,
    options: SnapshotOptions,
    keepForPreview: boolean
  ): Promise<string> {
    const view = glViewRef.current;
    const gl = glRef.current;
    const resources = resourcesRef.current;
    assertCondition(view !== null && gl !== null && resources !== null, 'GLView 尚未初始化完成。');

    drawTriangle(gl, resources);
    gl.endFrameEXP();

    const shot = await view.takeSnapshotAsync(options);
    try {
      assertCondition(
        typeof shot.localUri === 'string' && shot.localUri.startsWith('file://'),
        `格式 ${format} 返回了无效 localUri：${String(shot.localUri)}`
      );
      assertCondition(
        shot.width > 0 && shot.height > 0,
        `格式 ${format} 返回了无效尺寸：${shot.width}×${shot.height}`
      );

      const inspected = await inspectSnapshotFile(shot.localUri, format);
      if (keepForPreview) {
        updatePreview(shot.localUri);
      } else {
        deleteFileQuietly(shot.localUri);
      }
      return `${format}→${inspected.detected} (${shot.width}×${shot.height}, ${inspected.byteLength} B)`;
    } catch (error) {
      deleteFileQuietly(shot.localUri);
      throw error;
    }
  }

  function runAllFormats() {
    void run(async () => {
      assertHarmonyGL();
      const jpeg = await captureSingle('jpeg', { format: 'jpeg', compress: 0.85 }, false);
      const webp = await captureSingle('webp', { format: 'webp', compress: 0.8 }, false);
      const png = await captureSingle('png', { format: 'png', flip: false }, true);
      const summary = `${jpeg}；${webp}；${png}`;
      setSnapshotMeta(png);
      return `全格式截图校验通过：${summary}`;
    });
  }

  function runSingleFormat(format: NonNullable<SnapshotOptions['format']>, flip = false) {
    void run(async () => {
      assertHarmonyGL();
      const result = await captureSingle(
        format,
        { format, compress: format === 'png' ? 1 : 0.85, flip },
        true
      );
      setSnapshotMeta(`${result}${flip ? ' · flip=true' : ''}`);
      return `单格式截图通过：${result}${flip ? '（已垂直翻转）' : ''}`;
    });
  }

  return (
    <GLCaseLayout spec={spec} state={state} manual>
      <View style={styles.glHost}>
        <GLView
          ref={(view) => {
            glViewRef.current = view;
          }}
          onContextCreate={handleContextCreate}
          style={styles.glView}
        />
        <Text style={styles.glFoot}>
          {contextId > 0 ? `上下文 #${contextId} 已绘制 RGB 三角形` : '等待 onContextCreate 握手…'}
        </Text>
      </View>

      <DataRow label="最近快照" value={snapshotMeta} />

      <ActionButton
        label={spec.action}
        disabled={contextId === 0 || state.phase === 'running'}
        onPress={runAllFormats}
      />

      <ActionRow>
        <ActionButton
          label="JPEG"
          tone="secondary"
          disabled={contextId === 0 || state.phase === 'running'}
          onPress={() => runSingleFormat('jpeg')}
        />
        <ActionButton
          label="PNG"
          tone="secondary"
          disabled={contextId === 0 || state.phase === 'running'}
          onPress={() => runSingleFormat('png')}
        />
        <ActionButton
          label="WebP"
          tone="secondary"
          disabled={contextId === 0 || state.phase === 'running'}
          onPress={() => runSingleFormat('webp')}
        />
        <ActionButton
          label="PNG (flip)"
          tone="secondary"
          disabled={contextId === 0 || state.phase === 'running'}
          onPress={() => runSingleFormat('png', true)}
        />
      </ActionRow>

      {previewUri !== null
        ? (
            <View style={styles.previewBox}>
              <Text style={styles.previewLabel}>快照文件预览（Image source.uri = localUri）</Text>
              <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="contain" />
            </View>
          )
        : null}

      <Note>
        takeSnapshotAsync 支持在 endFrameEXP() 呈现后捕获刚呈现的画面；WebP 在无系统 WebP 编码器的设备上会自动回退为 PNG。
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
    height: 200,
    overflow: 'hidden',
  },
  glFoot: {
    color: palette.muted,
    fontFamily: 'monospace',
    fontSize: 11,
  },
  previewBox: {
    gap: 8,
  },
  previewLabel: {
    color: palette.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  previewImage: {
    backgroundColor: '#101010',
    borderRadius: 10,
    height: 140,
    width: '100%',
  },
});
