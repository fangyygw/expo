import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset, LivePhotoViewType } from 'expo-live-photo';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { prepareLivePhotoSample } from '../helpers';

export default function LivePhotoErrorRecoveryCase() {
  const spec = livePhotoCases['F-04-002'];
  const viewRef = useRef<LivePhotoViewType>(null);
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [status, setStatus] = useState('未加载');
  const [events, setEvents] = useState<string[]>([]);
  const [lastError, setLastError] = useState('');

  const available = LivePhotoView.isAvailable();

  function pushEvent(name: string, nextStatus: string) {
    setEvents(prev => [...prev.slice(-9), name]);
    setStatus(nextStatus);
  }

  function triggerError() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片错误恢复。');
      }
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      setLastError('');
      setSource({
        photoUri: 'https://example.invalid/not-local.jpg',
        pairedVideoUri: 'https://example.invalid/not-local.mp4',
      });
      return '已传入非法网络资源触发 onLoadError；接下来请点击「恢复有效样例」。';
    });
  }

  function recoverValid() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片错误恢复。');
      }
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      setLastError('');
      const asset = await prepareLivePhotoSample('default');
      setSource(asset);
      return '已切换为有效本地沙箱样例，请确认画面恢复并触发 onLoadComplete。';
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
                  ref={viewRef}
                  source={source}
                  style={StyleSheet.absoluteFill}
                  contentFit="contain"
                  isMuted
                  onLoadStart={() => pushEvent('loadStart', '加载中')}
                  onPreviewPhotoLoad={() => pushEvent('preview', '预览已加载')}
                  onLoadComplete={() => pushEvent('complete', '已恢复可播放')}
                  onLoadError={(error) => {
                    pushEvent('error', '加载失败');
                    setLastError(error.message);
                  }}
                  onPlaybackStart={() => pushEvent('playStart', '播放中')}
                  onPlaybackStop={() => pushEvent('playStop', '已停止')}
                />
              )
            : <Text style={styles.placeholder}>设备不支持实况照片</Text>}
        </View>
        <DataRow label="当前状态" value={status} />
        <DataRow label="事件轨迹" value={events.join(' → ') || '尚未收到事件'} />
        {lastError ? <Note>错误消息：{lastError}</Note> : null}
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            tone="danger"
            onPress={triggerError}
          />
          <ActionButton
            label="恢复有效样例"
            disabled={state.phase === 'running'}
            onPress={recoverValid}
          />
          <ActionButton
            label="播放验证"
            tone="secondary"
            onPress={() => viewRef.current?.startPlayback('full')}
          />
          <ActionButton
            label="清空 source(null)"
            tone="secondary"
            onPress={() => {
              setSource(null);
              setStatus('已清空');
            }}
          />
        </ActionRow>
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
