import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset } from 'expo-live-photo';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { type LivePhotoSampleVariant, prepareLivePhotoSample } from '../helpers';

const VARIANT_LABELS: Record<LivePhotoSampleVariant, string> = {
  default: '标准 file:// 样例',
  alt: '备用图切换样例',
  absPath: '绝对路径（/ 开头）样例',
  special: '特殊文件名（中文/空格/%/#）样例',
};

export default function LivePhotoPathVariantsCase() {
  const spec = livePhotoCases['F-02-002'];
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [variant, setVariant] = useState<LivePhotoSampleVariant | null>(null);
  const [status, setStatus] = useState('未加载');
  const [completeCount, setCompleteCount] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [lastError, setLastError] = useState('');

  const available = LivePhotoView.isAvailable();

  function loadVariant(nextVariant: LivePhotoSampleVariant) {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片路径解析。');
      }
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      setLastError('');
      setVariant(nextVariant);
      setStatus(`正在准备：${VARIANT_LABELS[nextVariant]}`);
      const asset = await prepareLivePhotoSample(nextVariant);
      setSource(asset);
      return `${VARIANT_LABELS[nextVariant]} 已传入组件。\nphotoUri: ${asset.photoUri}\npairedVideoUri: ${asset.pairedVideoUri}`;
    });
  }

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
                  onPreviewPhotoLoad={() => setStatus('预览已加载')}
                  onLoadComplete={() => {
                    setCompleteCount(c => c + 1);
                    setStatus('可播放');
                  }}
                  onLoadError={(error) => {
                    setErrorCount(c => c + 1);
                    setStatus('加载失败');
                    setLastError(error.message);
                  }}
                />
              )
            : <Text style={styles.placeholder}>设备不支持实况照片</Text>}
        </View>
        <DataRow label="当前样例类型" value={variant ? VARIANT_LABELS[variant] : '尚未加载'} />
        <DataRow label="加载状态" value={status} />
        <DataRow label="成功 / 失败次数" value={`${completeCount} / ${errorCount}`} />
        {lastError ? <Note>最近错误：{lastError}</Note> : null}
        <ActionRow>
          <ActionButton
            label="加载标准样例"
            disabled={state.phase === 'running'}
            tone="secondary"
            onPress={() => loadVariant('default')}
          />
          <ActionButton
            label="加载备用样例"
            disabled={state.phase === 'running'}
            tone="secondary"
            onPress={() => loadVariant('alt')}
          />
          <ActionButton
            label="加载绝对路径样例"
            disabled={state.phase === 'running'}
            tone="secondary"
            onPress={() => loadVariant('absPath')}
          />
          <ActionButton
            label="加载特殊文件名样例"
            disabled={state.phase === 'running'}
            onPress={() => loadVariant('special')}
          />
        </ActionRow>
        <Note>
          特殊文件名样例将图片与视频复制为「实况 照片 100% #.jpg」与「实况 视频 100% #.mp4」，用于验证原生 URI 解码与转码逻辑。
        </Note>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  preview: {
    alignItems: 'center',
    backgroundColor: palette.canvas,
    borderRadius: 12,
    height: 220,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholder: {
    color: palette.muted,
    fontSize: 13,
  },
});
