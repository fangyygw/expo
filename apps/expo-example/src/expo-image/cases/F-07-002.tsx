import { CaseResult } from '@/src/registry';
import {
  ImageBackground,
  type ImageContentFit,
  type ImageErrorEventData,
  type ImageLoadEventData,
} from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import samplePng from '../../../assets/image/sample.png';

import {
  ActionButton,
  ActionRow,
  type AsyncResultState,
  DataRow,
  Panel,
  Tag,
} from '@/src/ui';

type FitOption = Extract<ImageContentFit, 'cover' | 'contain' | 'fill'>;

const RADIUS_OPTIONS = [0, 16, 40] as const;
const OPACITY_OPTIONS = [1, 0.6, 0.25] as const;
const FIT_OPTIONS: readonly FitOption[] = ['cover', 'contain', 'fill'];
const BLUR_OPTIONS = [0, 8, 20] as const;

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '属性已生效' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待调整' };
}

export default function F07002() {
  const [borderRadius, setBorderRadius] = useState<number>(16);
  const [opacity, setOpacity] = useState<number>(1);
  const [contentFit, setContentFit] = useState<FitOption>('cover');
  const [blurRadius, setBlurRadius] = useState<number>(0);
  const [result, setResult] = useState<AsyncResultState>({ phase: 'idle' });

  const updateSnapshot = (next: {
    borderRadius: number;
    opacity: number;
    contentFit: FitOption;
    blurRadius: number;
    action: string;
  }) => {
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: next.action,
          imageStyle: {
            borderRadius: next.borderRadius,
            opacity: next.opacity,
          },
          contentFit: next.contentFit,
          blurRadius: next.blurRadius,
        },
        null,
        2
      ),
    });
  };

  const handleSetRadius = (value: number) => {
    setBorderRadius(value);
    updateSnapshot({
      action: 'updateImageStyleBorderRadius',
      borderRadius: value,
      opacity,
      contentFit,
      blurRadius,
    });
  };

  const handleSetOpacity = (value: number) => {
    setOpacity(value);
    updateSnapshot({
      action: 'updateImageStyleOpacity',
      borderRadius,
      opacity: value,
      contentFit,
      blurRadius,
    });
  };

  const handleSetFit = (value: FitOption) => {
    setContentFit(value);
    updateSnapshot({
      action: 'updateContentFit',
      borderRadius,
      opacity,
      contentFit: value,
      blurRadius,
    });
  };

  const handleSetBlur = (value: number) => {
    setBlurRadius(value);
    updateSnapshot({
      action: 'updateBlurRadius',
      borderRadius,
      opacity,
      contentFit,
      blurRadius: value,
    });
  };

  const handleReset = () => {
    setBorderRadius(16);
    setOpacity(1);
    setContentFit('cover');
    setBlurRadius(0);
    updateSnapshot({
      action: 'resetDefaults',
      borderRadius: 16,
      opacity: 1,
      contentFit: 'cover',
      blurRadius: 0,
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          event: 'onLoad',
          width: event.source.width,
          height: event.source.height,
          imageStyle: { borderRadius, opacity },
          contentFit,
          blurRadius,
        },
        null,
        2
      ),
    });
  };

  const handleError = (event: ImageErrorEventData) => {
    setResult({
      phase: 'error',
      output: JSON.stringify({ event: 'onError', error: event.error }, null, 2),
    });
  };

  const status = getStatusMeta(result.phase);

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>
            使用内置本地图片 sample.png (160×96) 作为背景，外层容器固定直角虚线边框与浅灰底色，便于对比 imageStyle 与容器 style 的独立效果。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 分别切换 imageStyle.borderRadius（0 / 16 / 40）与 imageStyle.opacity（1 / 0.6 / 0.25）。
          </Text>
          <Text style={styles.specText}>2. 切换透传属性 contentFit（cover / contain / fill）观察背景图填充方式变化。</Text>
          <Text style={styles.specText}>3. 切换透传属性 blurRadius（0 / 8 / 20）观察背景图模糊且前景文字保持清晰。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• imageStyle 仅控制底层背景图圆角与透明度，容器边框与前景卡片不受 opacity 与 blurRadius 影响。</Text>
          <Text style={styles.specText}>• contentFit 与 blurRadius 透传至内部 Image 生效且支持组合调节。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <ImageBackground
          blurRadius={blurRadius}
          contentFit={contentFit}
          imageStyle={{ borderRadius, opacity }}
          onError={handleError}
          onLoad={handleLoad}
          source={samplePng}
          style={styles.bgContainer}
        >
          <View style={styles.foregroundPill}>
            <Text style={styles.foregroundTitle}>前景子节点（独立不模糊、不透明）</Text>
            <Text style={styles.foregroundMeta}>
              radius={borderRadius} · opacity={opacity} · fit={contentFit} · blur={blurRadius}
            </Text>
          </View>
        </ImageBackground>

        <Text style={styles.groupLabel}>imageStyle.borderRadius</Text>
        <ActionRow>
          {RADIUS_OPTIONS.map(value => (
            <ActionButton
              key={`r-${value}`}
              label={`radius: ${value}`}
              onPress={() => handleSetRadius(value)}
              tone={borderRadius === value ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.groupLabel}>imageStyle.opacity</Text>
        <ActionRow>
          {OPACITY_OPTIONS.map(value => (
            <ActionButton
              key={`o-${value}`}
              label={`opacity: ${value}`}
              onPress={() => handleSetOpacity(value)}
              tone={opacity === value ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.groupLabel}>透传 contentFit</Text>
        <ActionRow>
          {FIT_OPTIONS.map(value => (
            <ActionButton
              key={`fit-${value}`}
              label={value}
              onPress={() => handleSetFit(value)}
              tone={contentFit === value ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.groupLabel}>透传 blurRadius</Text>
        <ActionRow>
          {BLUR_OPTIONS.map(value => (
            <ActionButton
              key={`blur-${value}`}
              label={`blur: ${value}`}
              onPress={() => handleSetBlur(value)}
              tone={blurRadius === value ? 'primary' : 'secondary'}
            />
          ))}
          <ActionButton label="重置默认" onPress={handleReset} tone="secondary" />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="imageStyle.borderRadius" value={String(borderRadius)} />
        <DataRow label="imageStyle.opacity" value={String(opacity)} />
        <DataRow label="contentFit" value={contentFit} />
        <DataRow label="blurRadius" value={String(blurRadius)} />
        <CaseResult state={result} expected="人工确认 imageStyle 只影响背景层，裁剪和模糊可组合。" manual />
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
  bgContainer: {
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    borderColor: '#6B7280',
    borderStyle: 'dashed',
    borderWidth: 1.5,
    height: 210,
    justifyContent: 'center',
    padding: 16,
    width: '100%',
  },
  foregroundPill: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D1D5DB',
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  foregroundTitle: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  foregroundMeta: {
    color: '#4B5563',
    fontFamily: 'monospace',
    fontSize: 11,
  },
  groupLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
