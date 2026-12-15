import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset, LivePhotoViewType, PlaybackStyle } from 'expo-live-photo';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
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

  function prepareAndLoad() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片播放控制。');
      }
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
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片播放控制。');
      }
      viewRef.current?.startPlayback(style);
      const label = style ? `startPlayback('${style}')` : 'startPlayback()';
      setLastAction(label);
      return `已调用 ${label}（当前状态：${status}）。`;
    });
  }

  function invokeStop() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片播放控制。');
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
          HarmonyOS 无 iOS 的短片段 hint 播放模式，传入 &apos;hint&apos; 会播放完整视频并仅在首次调用时打印控制台警告。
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
