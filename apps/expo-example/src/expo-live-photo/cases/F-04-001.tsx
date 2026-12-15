import { LivePhotoView } from 'expo-live-photo';
import type { LivePhotoAsset } from 'expo-live-photo';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Field, Note, Panel, Tag, palette } from '../../ui';
import { LivePhotoSpecPanel } from '../LivePhotoCase';
import { livePhotoCases } from '../config';
import { prepareLivePhotoSample } from '../helpers';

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

  const available = LivePhotoView.isAvailable();

  function prepareBaseline() {
    void run(async () => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片非法资源错误处理。');
      }
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      const asset = await prepareLivePhotoSample('default');
      setPhotoUri(asset.photoUri);
      setVideoUri(asset.pairedVideoUri);
      return '基准沙箱路径已填入输入框，可点击下方各类非法资源按钮验证 onLoadError。';
    });
  }

  function triggerSource(label: string, nextSource: LivePhotoAsset) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 实况照片非法资源错误处理。');
      }
      if (!available) {
        throw new CaseConditionError('当前设备不支持实况照片（LivePhotoView.isAvailable()=false）。');
      }
      setStatus(`正在校验：${label}`);
      setSource(nextSource);
      return `已触发「${label}」，请核对下方 onLoadError 回调消息且 onLoadComplete 未增加。`;
    });
  }

  const fallbackVideo = videoUri || 'file:///data/storage/el2/base/haps/entry/cache/missing.mp4';
  const fallbackPhoto = photoUri || 'file:///data/storage/el2/base/haps/entry/cache/missing.jpg';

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
                  }}
                  onLoadError={(error) => {
                    setErrorCount(c => c + 1);
                    setStatus('已触发 onLoadError');
                    setLastError(error.message);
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
            onPress={prepareBaseline}
          />
        </ActionRow>
        <ActionRow>
          <ActionButton
            label="空图片 URI"
            tone="secondary"
            onPress={() => triggerSource('空图片 URI', { photoUri: '', pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="空视频 URI"
            tone="secondary"
            onPress={() => triggerSource('空视频 URI', { photoUri: fallbackPhoto, pairedVideoUri: '' })}
          />
          <ActionButton
            label="网络 URI"
            tone="secondary"
            onPress={() => triggerSource('网络 URI', { photoUri: 'https://example.invalid/photo.jpg', pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="带查询参数 ?"
            tone="secondary"
            onPress={() => triggerSource('带查询参数', { photoUri: `${fallbackPhoto}?v=1`, pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="带片段 #"
            tone="secondary"
            onPress={() => triggerSource('带片段 #', { photoUri: `${fallbackPhoto}#section`, pairedVideoUri: fallbackVideo })}
          />
          <ActionButton
            label="不存在的文件"
            tone="secondary"
            onPress={() => triggerSource('不存在的文件', { photoUri: `${fallbackPhoto}.missing`, pairedVideoUri: fallbackVideo })}
          />
        </ActionRow>
        <Field label="自定义 photoUri" value={photoUri} onChangeText={setPhotoUri} placeholder="file:///.../photo.jpg" />
        <Field label="自定义 pairedVideoUri" value={videoUri} onChangeText={setVideoUri} placeholder="file:///.../video.mp4" />
        <ActionButton
          label="加载自定义输入"
          tone="secondary"
          onPress={() => triggerSource('自定义输入', { photoUri, pairedVideoUri: videoUri })}
        />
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
    height: 180,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholder: {
    color: palette.muted,
    fontSize: 13,
  },
});
