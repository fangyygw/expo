import { File, Paths } from 'expo-file-system';
import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset } from 'expo-live-photo';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Field, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { assertCondition, prepareLivePhotoSample } from '../helpers';

type PendingOutcome = {
  resolve: (outcome: { ok: boolean; message: string }) => void;
  timer: ReturnType<typeof setTimeout>;
};

export default function LivePhotoInvalidSourceCase() {
  const spec = livePhotoCases['F-04-001'];
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [photoUri, setPhotoUri] = useState('');
  const [videoUri, setVideoUri] = useState('');
  const [status, setStatus] = useState('未触发');
  const [errorCount, setErrorCount] = useState(0);
  const [completeCount, setCompleteCount] = useState(0);
  const [lastError, setLastError] = useState('—');
  const [logs, setLogs] = useState<string[]>([]);
  const pendingRef = useRef<PendingOutcome | null>(null);

  const available = LivePhotoView.isAvailable();

  useEffect(() => {
    return () => {
      if (pendingRef.current) {
        clearTimeout(pendingRef.current.timer);
        pendingRef.current = null;
      }
    };
  }, []);

  function settlePending(ok: boolean, message: string) {
    const current = pendingRef.current;
    if (!current) return;
    clearTimeout(current.timer);
    pendingRef.current = null;
    current.resolve({ ok, message });
  }

  function awaitInvalidSource(label: string, nextSource: LivePhotoAsset): Promise<string> {
    return new Promise((resolve, reject) => {
      if (pendingRef.current) {
        clearTimeout(pendingRef.current.timer);
        pendingRef.current = null;
      }
      const timer = setTimeout(() => {
        pendingRef.current = null;
        reject(new Error(`「${label}」等待 onLoadError 超时（5s）。`));
      }, 5000);
      pendingRef.current = {
        timer,
        resolve: ({ ok, message }) => {
          if (!ok) {
            reject(new Error(`「${label}」预期触发 onLoadError，但意外触发了 onLoadComplete。`));
            return;
          }
          if (!message.trim()) {
            reject(new Error(`「${label}」触发了 onLoadError，但 error.message 为空。`));
            return;
          }
          resolve(`${label}: ${message}`);
        },
      };
      setStatus(`正在校验：${label}`);
      setSource(nextSource);
    });
  }

  function prepareBaseline() {
    void run(async () => {
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      const asset = await prepareLivePhotoSample('default');
      setPhotoUri(asset.photoUri);
      setVideoUri(asset.pairedVideoUri);
      return '基准沙箱路径已填入输入框，可点击下方各类非法资源按钮验证 onLoadError。';
    });
  }

  function triggerSingle(label: string, nextSource: LivePhotoAsset) {
    void run(async () => {
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      setSource(null);
      await new Promise((resolve) => setTimeout(resolve, 60));
      const line = await awaitInvalidSource(label, nextSource);
      setLogs((prev) => [...prev.slice(-7), line]);
      return line;
    });
  }

  function runAllSixChecks() {
    void run(async () => {
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      setErrorCount(0);
      setCompleteCount(0);
      setLogs([]);

      let basePhoto = photoUri;
      let baseVideo = videoUri;
      if (!basePhoto || !baseVideo) {
        try {
          const asset = await prepareLivePhotoSample('default');
          basePhoto = asset.photoUri;
          baseVideo = asset.pairedVideoUri;
          setPhotoUri(basePhoto);
          setVideoUri(baseVideo);
        } catch {
          basePhoto = new File(Paths.cache, 'missing.jpg').uri;
          baseVideo = new File(Paths.cache, 'missing.mp4').uri;
        }
      }

      const cases: [string, LivePhotoAsset][] = [
        ['1. 空图片 URI', { photoUri: '', pairedVideoUri: baseVideo }],
        ['2. 空视频 URI', { photoUri: basePhoto, pairedVideoUri: '' }],
        ['3. 网络 URI', { photoUri: 'https://example.invalid/photo.jpg', pairedVideoUri: baseVideo }],
        ['4. 带查询参数 ?', { photoUri: `${basePhoto}?v=1`, pairedVideoUri: baseVideo }],
        ['5. 带片段 #', { photoUri: `${basePhoto}#section`, pairedVideoUri: baseVideo }],
        ['6. 不存在的文件', { photoUri: `${basePhoto}.missing`, pairedVideoUri: baseVideo }],
      ];

      const collected: string[] = [];
      for (const [label, invalidSource] of cases) {
        setSource(null);
        await new Promise((resolve) => setTimeout(resolve, 50));
        const line = await awaitInvalidSource(label, invalidSource);
        collected.push(line);
        setLogs([...collected]);
      }

      assertCondition(collected.length === 6, `预期完成 6 项非法校验，实际仅完成 ${collected.length} 项。`);
      return collected.join('\n');
    });
  }

  const fallbackVideo = videoUri || new File(Paths.cache, 'missing.mp4').uri;
  const fallbackPhoto = photoUri || new File(Paths.cache, 'missing.jpg').uri;

  return (
    <>
      <LivePhotoSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <DataRow label="设备支持" value={<Tag tone={available ? 'success' : 'danger'}>{String(available)}</Tag>} />
        <View style={styles.preview}>
          {available
            ? (
                <LivePhotoView
                  source={source}
                  style={StyleSheet.absoluteFill}
                  contentFit="contain"
                  isMuted
                  onLoadStart={() => setStatus('加载中')}
                  onLoadComplete={() => {
                    setCompleteCount(c => c + 1);
                    setStatus('意外加载成功');
                    settlePending(false, '');
                  }}
                  onLoadError={(error) => {
                    setErrorCount(c => c + 1);
                    setStatus('已触发 onLoadError');
                    setLastError(error.message);
                    settlePending(true, error.message);
                  }}
                />
              )
            : <Text style={styles.placeholder}>设备不支持实况照片</Text>}
        </View>
        <DataRow label="当前状态" value={status} />
        <DataRow label="onLoadError / onLoadComplete" value={`${errorCount} / ${completeCount}`} />
        <Note>最近 onLoadError.message：{lastError}</Note>
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={runAllSixChecks}
          />
          <ActionButton
            label="准备基准有效样例"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={prepareBaseline}
          />
        </ActionRow>
        <ActionRow>
          <ActionButton
            label="空图片 URI"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => triggerSingle('空图片 URI', { photoUri: '', pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="空视频 URI"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => triggerSingle('空视频 URI', { photoUri: fallbackPhoto, pairedVideoUri: '' })}
          />
          <ActionButton
            label="网络 URI"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => triggerSingle('网络 URI', { photoUri: 'https://example.invalid/photo.jpg', pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="带查询参数 ?"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => triggerSingle('带查询参数', { photoUri: `${fallbackPhoto}?v=1`, pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="带片段 #"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => triggerSingle('带片段 #', { photoUri: `${fallbackPhoto}#section`, pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="不存在的文件"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => triggerSingle('不存在的文件', { photoUri: `${fallbackPhoto}.missing`, pairedVideoUri: fallbackVideo })}
          />
        </ActionRow>
        {logs.length > 0 && (
          <View style={styles.logBox}>
            {logs.map((line, index) => (
              <Text key={`${index}-${line}`} style={styles.logLine}>
                {line}
              </Text>
            ))}
          </View>
        )}
        <Field label="自定义 photoUri" value={photoUri} onChangeText={setPhotoUri} placeholder="file:///.../photo.jpg" />
        <Field label="自定义 pairedVideoUri" value={videoUri} onChangeText={setVideoUri} placeholder="file:///.../video.mp4" />
        <ActionButton
          label="加载自定义输入"
          tone="secondary"
          disabled={state.phase === 'running'}
          onPress={() => triggerSingle('自定义输入', { photoUri, pairedVideoUri: videoUri })}
        />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
    backgroundColor: palette.canvas,
    borderRadius: 12,
    height: 180,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholder: {
    color: palette.muted,
    fontSize: 13,
  },
  logBox: {
    marginTop: 4,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    gap: 4,
  },
  logLine: {
    color: '#1F2937',
    fontSize: 12,
    lineHeight: 18,
  },
});
