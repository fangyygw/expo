import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset, LivePhotoViewType } from 'expo-live-photo';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { prepareLivePhotoSample } from '../helpers';

export default function LivePhotoMutedGestureCase() {
  const spec = livePhotoCases['F-03-003'];
  const viewRef = useRef<LivePhotoViewType>(null);
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [gesture, setGesture] = useState(true);
  const [status, setStatus] = useState('未加载');
  const [playEvents, setPlayEvents] = useState<string[]>([]);

  const available = LivePhotoView.isAvailable();

  useEffect(() => {
    return () => {
      try {
        viewRef.current?.stopPlayback();
      } catch {
        // Ignore cleanup errors on unmount
      }
    };
  }, []);

  function loadSample() {
    void run(async () => {
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      const asset = await prepareLivePhotoSample('default');
      setSource(asset);
      return `样例已加载（isMuted=${String(isMuted)}, useDefaultGestureRecognizer=${String(gesture)}）。请长按预览区及切换开关验证。`;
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
                  isMuted={isMuted}
                  useDefaultGestureRecognizer={gesture}
                  onLoadStart={() => setStatus('加载中')}
                  onLoadComplete={() => setStatus('可播放（可长按画面测试）')}
                  onLoadError={error => setStatus(`失败：${error.message}`)}
                  onPlaybackStart={() => {
                    setStatus('播放中');
                    setPlayEvents(prev => [...prev.slice(-7), 'start']);
                  }}
                  onPlaybackStop={() => {
                    setStatus('已停止');
                    setPlayEvents(prev => [...prev.slice(-7), 'stop']);
                  }}
                />
              )
            : <Text style={styles.placeholder}>设备不支持实况照片</Text>}
        </View>
        <DataRow label="当前状态" value={status} />
        <DataRow label="isMuted / gesture" value={`${String(isMuted)} / ${String(gesture)}`} />
        <DataRow label="播放事件序列" value={playEvents.join(' → ') || '尚未播放'} />
        <ActionRow>
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={loadSample}
          />
          <ActionButton
            label="开始播放"
            tone="secondary"
            onPress={() => viewRef.current?.startPlayback('full')}
          />
        </ActionRow>
        <ActionRow>
          <ActionButton
            label={`静音：${isMuted ? '开' : '关'}`}
            tone="secondary"
            onPress={() => {
              const next = !isMuted;
              setIsMuted(next);
              if (source) {
                void run(() => `已切换 isMuted=${String(next)}，播放中实时生效且不中断当前播放。`);
              }
            }}
          />
          <ActionButton
            label={`长按手势：${gesture ? '开' : '关'}`}
            tone="secondary"
            onPress={() => {
              const next = !gesture;
              setGesture(next);
              if (source) {
                void run(() => `已切换 useDefaultGestureRecognizer=${String(next)}，请长按画面确认手势是否生效。`);
              }
            }}
          />
        </ActionRow>
        <Note>修改 isMuted 会实时切换视频静音而不打断播放（与 iOS 行为一致）；关闭 useDefaultGestureRecognizer 后长按不再触发播放。</Note>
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
