import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset, LivePhotoViewType, PlaybackStyle } from 'expo-live-photo';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { prepareLivePhotoSample } from '../helpers';

export default function LivePhotoPlaybackControlCase() {
  const spec = livePhotoCases['F-03-001'];
  const viewRef = useRef<LivePhotoViewType>(null);
  const { state, run } = useCaseResult();
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [status, setStatus] = useState('未加载');
  const [playStartCount, setPlayStartCount] = useState(0);
  const [playStopCount, setPlayStopCount] = useState(0);
  const [lastAction, setLastAction] = useState('—');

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

  function prepareAndLoad() {
    void run(async () => {
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      const asset = await prepareLivePhotoSample('default');
      setSource(asset);
      setLastAction('加载样例');
      return '样例已传入，待状态变为「可播放」后请点击播放/停止按钮验证。';
    });
  }

  function invokePlay(style?: PlaybackStyle) {
    void run(() => {
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      viewRef.current?.startPlayback(style);
      const label = style ? `startPlayback('${style}')` : 'startPlayback()';
      setLastAction(label);
      return `已调用 ${label}（当前状态：${status}）。`;
    });
  }

  function invokeStop() {
    void run(() => {
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      viewRef.current?.stopPlayback();
      setLastAction('stopPlayback()');
      return '已调用 stopPlayback()。';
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
                  onLoadStart={() => setStatus('加载中')}
                  onPreviewPhotoLoad={() => setStatus('预览图已加载')}
                  onLoadComplete={() => setStatus('可播放')}
                  onLoadError={error => setStatus(`失败：${error.message}`)}
                  onPlaybackStart={() => {
                    setPlayStartCount(c => c + 1);
                    setStatus('播放中');
                  }}
                  onPlaybackStop={() => {
                    setPlayStopCount(c => c + 1);
                    setStatus('已停止');
                  }}
                />
              )
            : <Text style={styles.placeholder}>设备不支持实况照片</Text>}
        </View>
        <DataRow label="当前状态" value={status} />
        <DataRow label="最近操作" value={lastAction} />
        <DataRow label="播放开始 / 停止次数" value={`${playStartCount} / ${playStopCount}`} />
        <ActionRow>
          <ActionButton label="未就绪调用 startPlayback" tone="secondary" onPress={() => invokePlay()} />
          <ActionButton
            label={spec.action}
            disabled={state.phase === 'running'}
            onPress={prepareAndLoad}
          />
        </ActionRow>
        <ActionRow>
          <ActionButton label="播放默认（省略参数）" tone="secondary" onPress={() => invokePlay()} />
          <ActionButton label="播放 full" tone="secondary" onPress={() => invokePlay('full')} />
          <ActionButton label="播放 hint" tone="secondary" onPress={() => invokePlay('hint')} />
          <ActionButton label="停止播放" tone="secondary" onPress={invokeStop} />
        </ActionRow>
        <Note>
          支持 full（完整播放）与 hint（短预览自动停止）；HarmonyOS 与 iOS 在未加载完成前调用 startPlayback 均为安全 no-op。
        </Note>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual
          ready={state.phase === 'success' && playStartCount > 0}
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
