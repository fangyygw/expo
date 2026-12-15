import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageContentFit,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageProps,
} from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import appIconPng from '../../../assets/app-icon.png';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
} from '@/src/ui';

type ResizeModeValue = NonNullable<ImageProps['resizeMode']>;
type ContentFitOverride = 'none' | ImageContentFit;
type TransitionOverride = 'none' | '0' | '1500';
type AssetKey = 'sample' | 'appIcon';

const RESIZE_MODES: ResizeModeValue[] = ['cover', 'contain', 'stretch', 'repeat', 'center'];
const FADE_DURATIONS: number[] = [0, 300, 1200];

function mapResizeModeToExpectedFit(resizeMode: ResizeModeValue): string {
  if (resizeMode === 'stretch') return 'fill（由 stretch 映射）';
  if (resizeMode === 'center') return 'none（由 center 映射）';
  if (resizeMode === 'repeat') return 'cover（repeat 不支持，回退默认）';
  return resizeMode;
}

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '渲染完成' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载 / 淡入中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F02004() {
  const [resizeMode, setResizeMode] = useState<ResizeModeValue>('contain');
  const [contentFitOverride, setContentFitOverride] = useState<ContentFitOverride>('none');
  const [fadeDuration, setFadeDuration] = useState<number>(300);
  const [transitionOverride, setTransitionOverride] = useState<TransitionOverride>('none');
  const [assetKey, setAssetKey] = useState<AssetKey>('sample');
  const [reloadKey, setReloadKey] = useState(0);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    cacheType?: string;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const resolvedContentFit: ImageContentFit | undefined = contentFitOverride === 'none'
    ? undefined
    : contentFitOverride;
  const resolvedTransition: number | undefined = transitionOverride === 'none'
    ? undefined
    : Number(transitionOverride);

  const effectiveFitLabel = resolvedContentFit
    ? `${resolvedContentFit}（contentFit 优先覆盖 resizeMode）`
    : mapResizeModeToExpectedFit(resizeMode);
  const effectiveTransitionLabel = resolvedTransition !== undefined
    ? `${resolvedTransition} ms（transition 优先覆盖 fadeDuration）`
    : `${fadeDuration} ms（由 fadeDuration 映射）`;

  const currentSource = assetKey === 'sample' ? samplePng : appIconPng;

  const triggerPreview = (
    nextResizeMode: ResizeModeValue,
    nextContentFit: ContentFitOverride,
    nextFadeDuration: number,
    nextTransition: TransitionOverride,
    nextAsset: AssetKey,
    remount: boolean
  ) => {
    setResizeMode(nextResizeMode);
    setContentFitOverride(nextContentFit);
    setFadeDuration(nextFadeDuration);
    setTransitionOverride(nextTransition);
    setAssetKey(nextAsset);
    if (remount) {
      setReloadKey(n => n + 1);
      setLoadInfo({});
      setResult({
        phase: 'running',
        output: `重新挂载预览，观察缩放与淡入过渡（asset=${nextAsset}, resizeMode=${nextResizeMode}, fadeDuration=${nextFadeDuration}ms）`,
      });
    } else {
      setResult({
        phase: 'success',
        output: JSON.stringify(
          {
            asset: nextAsset,
            resizeMode: nextResizeMode,
            contentFit: nextContentFit === 'none' ? undefined : nextContentFit,
            fadeDuration: nextFadeDuration,
            transition: nextTransition === 'none' ? undefined : Number(nextTransition),
          },
          null,
          2
        ),
      });
    }
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      width: event.source.width,
      height: event.source.height,
      cacheType: event.cacheType,
    };
    setLoadInfo(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          asset: assetKey,
          resizeMode,
          contentFit: resolvedContentFit ?? 'undefined',
          fadeDuration,
          transition: resolvedTransition ?? 'undefined',
          effectiveFit: effectiveFitLabel,
          effectiveTransition: effectiveTransitionLabel,
          ...info,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    setResult({
      phase: 'error',
      output: JSON.stringify(
        {
          event: 'onError',
          error: event.error,
        },
        null,
        2
      ),
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            内置本地静态图 sample.png（160×96）与 app-icon.png，固定在 260×150 边框容器中便于观察缩放与淡入效果。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 保持 contentFit 未设置，依次切换 resizeMode（cover / contain / stretch / repeat / center）观察缩放行为。
          </Text>
          <Text style={styles.specText}>
            2. 开启 contentFit（如 fill 或 cover），验证同时设置时 contentFit 优先级高于 resizeMode。
          </Text>
          <Text style={styles.specText}>
            3. 保持 transition 未设置，切换 fadeDuration（0 / 300 / 1200 ms）并点击「切图并重挂载触发淡入」观察淡入时长。
          </Text>
          <Text style={styles.specText}>
            4. 设置 transition（如 0 ms 或 1500 ms）与 fadeDuration 共存，验证 transition 优先级高于 fadeDuration。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 未设置 contentFit 时 resizeMode 正常生效（stretch-&gt;fill，center-&gt;none，repeat 回退不报错）。
          </Text>
          <Text style={styles.specText}>
            • 未设置 transition 时 fadeDuration 正常控制淡入耗时；同时传入新属性时新属性优先覆盖废弃属性。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewStage}>
          <View style={styles.imageFrame}>
            <Image
              key={`${assetKey}-${reloadKey}`}
              contentFit={resolvedContentFit}
              fadeDuration={fadeDuration}
              onError={handleError}
              onLoad={handleLoad}
              resizeMode={resizeMode}
              source={currentSource}
              style={styles.previewImage}
              transition={resolvedTransition}
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>1. 废弃属性 resizeMode</Text>
        <ActionRow>
          {RESIZE_MODES.map(mode => (
            <ActionButton
              key={mode}
              label={mode}
              onPress={() =>
                triggerPreview(
                  mode,
                  contentFitOverride,
                  fadeDuration,
                  transitionOverride,
                  assetKey,
                  false
                )}
              tone={resizeMode === mode ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>2. 对比优先级：contentFit（设置后覆盖 resizeMode）</Text>
        <ActionRow>
          <ActionButton
            label="未设置"
            onPress={() =>
              triggerPreview(resizeMode, 'none', fadeDuration, transitionOverride, assetKey, false)}
            tone={contentFitOverride === 'none' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="contentFit=cover"
            onPress={() =>
              triggerPreview(
                resizeMode,
                'cover',
                fadeDuration,
                transitionOverride,
                assetKey,
                false
              )}
            tone={contentFitOverride === 'cover' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="contentFit=contain"
            onPress={() =>
              triggerPreview(
                resizeMode,
                'contain',
                fadeDuration,
                transitionOverride,
                assetKey,
                false
              )}
            tone={contentFitOverride === 'contain' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="contentFit=fill"
            onPress={() =>
              triggerPreview(resizeMode, 'fill', fadeDuration, transitionOverride, assetKey, false)}
            tone={contentFitOverride === 'fill' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <Text style={styles.sectionLabel}>3. 废弃属性 fadeDuration（毫秒）</Text>
        <ActionRow>
          {FADE_DURATIONS.map(ms => (
            <ActionButton
              key={String(ms)}
              label={`${ms} ms`}
              onPress={() =>
                triggerPreview(
                  resizeMode,
                  contentFitOverride,
                  ms,
                  transitionOverride,
                  assetKey,
                  true
                )}
              tone={fadeDuration === ms ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>4. 对比优先级：transition（设置后覆盖 fadeDuration）</Text>
        <ActionRow>
          <ActionButton
            label="未设置"
            onPress={() =>
              triggerPreview(resizeMode, contentFitOverride, fadeDuration, 'none', assetKey, true)}
            tone={transitionOverride === 'none' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="transition=0 ms"
            onPress={() =>
              triggerPreview(resizeMode, contentFitOverride, fadeDuration, '0', assetKey, true)}
            tone={transitionOverride === '0' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="transition=1500 ms"
            onPress={() =>
              triggerPreview(resizeMode, contentFitOverride, fadeDuration, '1500', assetKey, true)}
            tone={transitionOverride === '1500' ? 'primary' : 'secondary'}
          />
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="切图并重挂载触发淡入"
            onPress={() =>
              triggerPreview(
                resizeMode,
                contentFitOverride,
                fadeDuration,
                transitionOverride,
                assetKey === 'sample' ? 'appIcon' : 'sample',
                true
              )}
            tone="primary"
          />
          <ActionButton
            label="同图重挂载预览"
            onPress={() =>
              triggerPreview(
                resizeMode,
                contentFitOverride,
                fadeDuration,
                transitionOverride,
                assetKey,
                true
              )}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="resizeMode" value={resizeMode} />
        <DataRow label="contentFit" value={resolvedContentFit ?? 'undefined（未设置）'} />
        <DataRow label="预期生效缩放" value={effectiveFitLabel} />
        <DataRow label="fadeDuration" value={`${fadeDuration} ms`} />
        <DataRow
          label="transition"
          value={resolvedTransition !== undefined ? `${resolvedTransition} ms` : 'undefined（未设置）'}
        />
        <DataRow label="预期生效过渡" value={effectiveTransitionLabel} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="人工对比 resizeMode 和 fadeDuration 的兼容效果，以及新属性覆盖行为。" manual />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
  previewStage: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    justifyContent: 'center',
    padding: 14,
  },
  imageFrame: {
    backgroundColor: '#DBEAFE',
    borderColor: '#2563EB',
    borderRadius: 8,
    borderWidth: 2,
    height: 150,
    overflow: 'hidden',
    width: 260,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
