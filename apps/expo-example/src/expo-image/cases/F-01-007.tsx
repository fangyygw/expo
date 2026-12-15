import { CaseResult } from '@/src/registry';
import { Image, type ImageErrorEventData, type ImageLoadEventData } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import animationGif from '../../../assets/image/animation.gif';
import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
} from '@/src/ui';

type AssetMode = 'gif' | 'png';

const ASSET_MAP: Record<AssetMode, { expectedAnimated: boolean; label: string; source: number }> = {
  gif: {
    expectedAnimated: true,
    label: 'animation.gif（动图）',
    source: animationGif,
  },
  png: {
    expectedAnimated: false,
    label: 'sample.png（静态图对比）',
    source: samplePng,
  },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '校验通过' };
  if (phase === 'error') return { tone: 'danger', text: '校验异常 / 失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F01007() {
  const [selected, setSelected] = useState<AssetMode>('gif');
  const [autoplay, setAutoplay] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadInfo, setLoadInfo] = useState<{
    width?: number;
    height?: number;
    isAnimated?: boolean;
    mediaType?: string | null;
    cacheType?: string;
    matchedExpectation?: boolean;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const current = ASSET_MAP[selected];

  const handleSelect = (nextMode: AssetMode) => {
    setSelected(nextMode);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `开始加载 ${ASSET_MAP[nextMode].label}...`,
    });
  };

  const handleToggleAutoplay = () => {
    setAutoplay(prev => !prev);
    setReloadKey(n => n + 1);
    setLoadInfo({});
    setResult({
      phase: 'running',
      output: `切换 autoplay=${String(!autoplay)} 并重新加载 ${current.label}`,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const isAnimated = event.source.isAnimated;
    const matchedExpectation = current.expectedAnimated
      ? isAnimated === true
      : isAnimated !== true;

    const info = {
      width: event.source.width,
      height: event.source.height,
      isAnimated,
      mediaType: event.source.mediaType,
      cacheType: event.cacheType,
      matchedExpectation,
    };
    setLoadInfo(info);
    setResult({
      phase: matchedExpectation ? 'success' : 'error',
      output: JSON.stringify(
        {
          event: 'onLoad',
          asset: current.label,
          autoplay,
          expectedAnimated: current.expectedAnimated,
          actualIsAnimated: isAnimated,
          matchedExpectation,
          width: event.source.width,
          height: event.source.height,
          mediaType: event.source.mediaType,
          cacheType: event.cacheType,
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
          asset: current.label,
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
            已内置本地动图资源 assets/image/animation.gif 与静态对照资源 assets/image/sample.png。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 进入页面观察默认加载的 animation.gif 动画播放效果。</Text>
          <Text style={styles.specText}>2. 检查 Result 中 onLoad.source.isAnimated 是否严格等于 true。</Text>
          <Text style={styles.specText}>3. 点击「sample.png（静态图对比）」，对比静态图的 isAnimated 返回值。</Text>
          <Text style={styles.specText}>4. 可切换 autoplay 观察动图自动播放与暂停首帧的差异。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• animation.gif 流畅播放且 onLoad.source.isAnimated === true。</Text>
          <Text style={styles.specText}>• sample.png 静态展示且 onLoad.source.isAnimated 不为 true（false / undefined）。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            key={`${selected}-${String(autoplay)}-${reloadKey}`}
            autoplay={autoplay}
            contentFit="contain"
            onError={handleError}
            onLoad={handleLoad}
            source={current.source}
            style={styles.previewImage}
          />
        </View>

        <ActionRow>
          <ActionButton
            label="animation.gif（动图）"
            onPress={() => handleSelect('gif')}
            tone={selected === 'gif' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="sample.png（静态图对比）"
            onPress={() => handleSelect('png')}
            tone={selected === 'png' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={`autoplay: ${autoplay ? 'ON' : 'OFF'}`}
            onPress={handleToggleAutoplay}
            tone="secondary"
          />
          <ActionButton
            label="重新加载"
            onPress={() => handleSelect(selected)}
            tone="secondary"
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="当前资源" value={current.label} />
        <DataRow label="autoplay" value={String(autoplay)} />
        <DataRow
          label="onLoad.source.isAnimated"
          value={loadInfo.isAnimated === undefined ? 'undefined' : String(loadInfo.isAnimated)}
        />
        <DataRow
          label="isAnimated 校验"
          value={
            loadInfo.matchedExpectation === undefined
              ? '-'
              : loadInfo.matchedExpectation
                ? `通过（期望 ${String(current.expectedAnimated)}）`
                : `不匹配（期望 ${String(current.expectedAnimated)}）`
          }
        />
        <DataRow label="mediaType" value={loadInfo.mediaType ?? '-'} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <DataRow label="cacheType" value={loadInfo.cacheType ?? '-'} />
        <CaseResult state={result} expected="核对 isAnimated 回调；人工确认 GIF 播放、PNG 静态显示。" manual />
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
  previewBox: {
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    height: 180,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 12,
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
