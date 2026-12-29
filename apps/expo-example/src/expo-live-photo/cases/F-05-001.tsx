import { StyleSheet, Text, View } from 'react-native';
import {
  LivePhotoView,
  type LivePhotoAsset,
  type LivePhotoViewType,
  type PlaybackStyle,
} from 'expo-live-photo';
import { useEffect, useRef, useState } from 'react';
import { CaseConditionError } from '../../registry';
import { prepareLivePhotoSample } from '../helpers';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '开始事件计数增加，预览中可观察到播放。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const view = useRef<LivePhotoViewType>(null);
  const [source, setSource] = useState<LivePhotoAsset | null>(null);
  const [status, setStatus] = useState('未加载');
  const [ready, setReady] = useState(false);
  const [events, setEvents] = useState(0);
  const [style, setStyle] = useState<PlaybackStyle>('full');
  const available = LivePhotoView.isAvailable();

  useEffect(() => {
    return () => {
      try {
        view.current?.stopPlayback();
      } catch {
        // Ignore cleanup errors on unmount
      }
    };
  }, []);

  async function verify() {
    if (!available) throw new CaseConditionError('当前平台不支持实况照片（LivePhotoView.isAvailable()=false）。');
    if (!view.current || !ready) throw new CaseConditionError('请按说明准备样例与播放状态。');
    view.current.startPlayback(style);
    return '已调用 startPlayback()，请观察画面和事件计数。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'需使用支持实况照片的设备；HarmonyOS 使用内置样例，iOS 需提前在系统相册保存至少一张实况照片并授予相册权限。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「加载样例」，等到状态为「可播放」。'}</Text>
          <Text style={styles.text}>{'2. 点击「开始播放」。'}</Text>
          <Text style={styles.text}>
            {'3. 核对开始计数增加。待播放结束后切换样式，再执行一次。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'开始播放实况照片'}>
        {available && (
          <LivePhotoView
            ref={view}
            source={source}
            style={{ height: 168 }}
            isMuted
            contentFit="contain"
            onLoadComplete={() => {
              setReady(true);
              setStatus('可播放');
            }}
            onLoadError={(error) => {
              setReady(false);
              setStatus(error.message);
            }}
            onPlaybackStart={() => {
              setStatus('播放中');
              setEvents((count) => count + 1);
            }}
            onPlaybackStop={() => {
              setStatus('已停止');
            }}
          />
        )}
        <DataRow label="状态" value={available ? status : '设备不支持实况照片'} />
        <DataRow label="开始事件次数" value={String(events)} />
        <ActionButton
          label="加载样例"
          disabled={state.phase === 'running'}
          tone="secondary"
          onPress={() =>
            void run(async () => {
              if (!available) throw new CaseConditionError('设备不支持实况照片。');
              if (source && ready) return '样例已就绪。';
              setStatus('加载中');
              setSource(await prepareLivePhotoSample('default'));
              return '样例已传入，等待加载回调。';
            })
          }
        />
        <DataRow label="当前播放样式" value={style ?? '默认'} />
        <ActionButton
          label="切换 full / hint"
          tone="secondary"
          onPress={() => setStyle((value) => (value === 'full' ? 'hint' : 'full'))}
        />
        <ActionButton
          label={'开始播放'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={events > 0} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
