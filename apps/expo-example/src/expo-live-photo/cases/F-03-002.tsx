import { LivePhotoView } from 'expo-live-photo';
import type { ContentFit, LivePhotoAsset } from 'expo-live-photo';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { prepareLivePhotoSample } from '../helpers';

export default function LivePhotoContentFitCase() {
  const spec = livePhotoCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [contentFit, setContentFit] = useState<ContentFit>('contain');
  const [status, setStatus] = useState('未加载');
  const [loadStartCount, setLoadStartCount] = useState(0);
  const [loadCompleteCount, setLoadCompleteCount] = useState(0);

  const available = LivePhotoView.isAvailable();

  function loadSample() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片 contentFit 切换。');
      }
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      const asset = await prepareLivePhotoSample('default');
      setSource(asset);
      return `已加载样例，当前 contentFit="${contentFit}"；请切换 contain / cover 观察缩放效果与重加载计数。`;
    });
  }

  function switchFit(next: ContentFit) {
    setContentFit(next);
    if (source) {
      void run(() => `已切换 contentFit="${next}"，预期触发重新加载并更新视图缩放方式。`);
    }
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
                  contentFit={contentFit}
                  isMuted
                  onLoadStart={() => {
                    setLoadStartCount(c => c + 1);
                    setStatus('加载中');
                  }}
                  onLoadComplete={() => {
                    setLoadCompleteCount(c => c + 1);
                    setStatus('可播放');
                  }}
                  onLoadError={error => setStatus(`失败：${error.message}`)}
                />
              )
            : <Text style={styles.placeholder}>设备不支持实况照片</Text>}
        </View>
        <DataRow label="contentFit" value={contentFit} />
        <DataRow label="加载状态" value={status} />
        <DataRow label="onLoadStart / onLoadComplete" value={`${loadStartCount} / ${loadCompleteCount}`} />
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={loadSample}
          />
          <ActionButton
            label="切换为 contain"
            tone={contentFit === 'contain' ? 'primary' : 'secondary'}
            onPress={() => switchFit('contain')}
          />
          <ActionButton
            label="切换为 cover"
            tone={contentFit === 'cover' ? 'primary' : 'secondary'}
            onPress={() => switchFit('cover')}
          />
        </ActionRow>
        <Note>在 HarmonyOS 原生实现中，修改 contentFit 会重新加载资源以重建系统 MovingPhotoView 缩放配置。</Note>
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
