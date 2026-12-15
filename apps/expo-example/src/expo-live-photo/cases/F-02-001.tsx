import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset } from 'expo-live-photo';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import {
  INITIAL_EVENT_COUNTS,
  type LivePhotoEventCounts,
  prepareLivePhotoSample,
} from '../helpers';

export default function LivePhotoSandboxLoadCase() {
  const spec = livePhotoCases['F-02-001'];
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [mounted, setMounted] = useState(true);
  const [status, setStatus] = useState('未加载');
  const [counts, setCounts] = useState<LivePhotoEventCounts>(INITIAL_EVENT_COUNTS);
  const [events, setEvents] = useState<string[]>([]);
  const [lastError, setLastError] = useState('');

  const available = LivePhotoView.isAvailable();

  function record(event: keyof LivePhotoEventCounts, nextStatus: string) {
    setCounts(prev => ({ ...prev, [event]: prev[event] + 1 }));
    setEvents(prev => [...prev.slice(-11), event]);
    setStatus(nextStatus);
  }

  function loadSample() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片加载事件链。');
      }
      if (!available) {
        throw new CaseConditionError('当前设备 LivePhotoView.isAvailable() 为 false，不支持实况照片。');
      }
      setLastError('');
      setMounted(true);
      setStatus('正在准备沙箱样例');
      const asset = await prepareLivePhotoSample('default');
      setSource(asset);
      return `已加载本地沙箱样例。\nphotoUri: ${asset.photoUri}\npairedVideoUri: ${asset.pairedVideoUri}`;
    });
  }

  return (
    <>
      <LivePhotoSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <DataRow label="设备支持" value={<Tag tone={available ? 'success' : 'danger'}>{String(available)}</Tag>} />
        <View style={styles.preview}>
          {available && mounted
            ? (
                <LivePhotoView
                  source={source}
                  style={StyleSheet.absoluteFill}
                  contentFit="contain"
                  isMuted
                  onLoadStart={() => record('onLoadStart', '加载中')}
                  onPreviewPhotoLoad={() => record('onPreviewPhotoLoad', '预览图已加载')}
                  onLoadComplete={() => record('onLoadComplete', '可播放')}
                  onLoadError={(error) => {
                    record('onLoadError', '加载失败');
                    setLastError(error.message);
                  }}
                  onPlaybackStart={() => record('onPlaybackStart', '播放中')}
                  onPlaybackStop={() => record('onPlaybackStop', '已停止')}
                />
              )
            : <Text style={styles.placeholder}>{mounted ? '设备不支持实况照片' : '组件已卸载'}</Text>}
        </View>
        <DataRow label="加载状态" value={status} />
        <DataRow label="事件顺序" value={events.join(' → ') || '尚未收到事件'} />
        <DataRow
          label="事件计数"
          value={`start=${counts.onLoadStart} / preview=${counts.onPreviewPhotoLoad} / complete=${counts.onLoadComplete} / error=${counts.onLoadError}`}
        />
        {lastError ? <Note>最近错误：{lastError}</Note> : null}
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={loadSample}
          />
          <ActionButton
            label="清空 source"
            tone="secondary"
            onPress={() => {
              setSource(null);
              setStatus('已清空');
            }}
          />
          <ActionButton
            label={mounted ? '卸载组件' : '挂载组件'}
            tone="secondary"
            onPress={() => {
              setMounted(prev => !prev);
              setStatus(mounted ? '已卸载' : '等待加载');
            }}
          />
          <ActionButton
            label="重置事件"
            tone="secondary"
            onPress={() => {
              setCounts(INITIAL_EVENT_COUNTS);
              setEvents([]);
              setLastError('');
            }}
          />
        </ActionRow>
        <Note>内置样例由应用沙箱内的 JPEG 静态图与 MP4 短视频配对生成；请确认预览图可见且事件顺序正确。</Note>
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
