import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageContentFit,
  type ImageErrorEventData,
  type ImageLoadEventData,
  type ImageStyle,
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

type RadiusPresetKey = 'none' | 'uniform24' | 'circle' | 'diagCorners' | 'asymmetric';
type BorderPresetKey = 'none' | 'blue3' | 'red6' | 'green4';
type BgPresetKey = 'gray' | 'amber' | 'slate' | 'transparent';
type FitMode = Extract<ImageContentFit, 'cover' | 'contain'>;

const RADIUS_PRESETS: Record<RadiusPresetKey, { label: string; style: ImageStyle }> = {
  none: {
    label: '无圆角 (0)',
    style: { borderRadius: 0 },
  },
  uniform24: {
    label: '统一圆角 (24)',
    style: { borderRadius: 24 },
  },
  circle: {
    label: '正圆 (90)',
    style: { borderRadius: 90 },
  },
  diagCorners: {
    label: '对角独立 (TL44/BR44)',
    style: {
      borderBottomLeftRadius: 0,
      borderBottomRightRadius: 44,
      borderTopLeftRadius: 44,
      borderTopRightRadius: 0,
    },
  },
  asymmetric: {
    label: '四角独立 (48/8/32/16)',
    style: {
      borderBottomLeftRadius: 16,
      borderBottomRightRadius: 32,
      borderTopLeftRadius: 48,
      borderTopRightRadius: 8,
    },
  },
};

const BORDER_PRESETS: Record<
  BorderPresetKey,
  { borderColor: string; borderWidth: number; label: string }
> = {
  none: { borderColor: 'transparent', borderWidth: 0, label: '无边框 (0)' },
  blue3: { borderColor: '#007AFF', borderWidth: 3, label: '蓝色 3px' },
  red6: { borderColor: '#FF3B30', borderWidth: 6, label: '红色 6px' },
  green4: { borderColor: '#34C759', borderWidth: 4, label: '绿色 4px' },
};

const BG_PRESETS: Record<BgPresetKey, { color: string; label: string }> = {
  gray: { color: '#E5E7EB', label: '浅灰 #E5E7EB' },
  amber: { color: '#FEF3C7', label: '暖黄 #FEF3C7' },
  slate: { color: '#1E293B', label: '深蓝 #1E293B' },
  transparent: { color: 'transparent', label: '透明' },
};

const RADIUS_ORDER: RadiusPresetKey[] = ['none', 'uniform24', 'circle', 'diagCorners', 'asymmetric'];
const BORDER_ORDER: BorderPresetKey[] = ['none', 'blue3', 'red6', 'green4'];
const BG_ORDER: BgPresetKey[] = ['gray', 'amber', 'slate', 'transparent'];

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '样式已应用' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F03006() {
  const [radiusKey, setRadiusKey] = useState<RadiusPresetKey>('uniform24');
  const [borderKey, setBorderKey] = useState<BorderPresetKey>('blue3');
  const [bgKey, setBgKey] = useState<BgPresetKey>('amber');
  const [contentFit, setContentFit] = useState<FitMode>('cover');
  const [useSample, setUseSample] = useState(false);
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const radiusConfig = RADIUS_PRESETS[radiusKey];
  const borderConfig = BORDER_PRESETS[borderKey];
  const bgConfig = BG_PRESETS[bgKey];

  const activeImageStyle: ImageStyle = {
    backgroundColor: bgConfig.color,
    borderColor: borderConfig.borderColor,
    borderWidth: borderConfig.borderWidth,
    height: 180,
    width: 180,
    ...radiusConfig.style,
  };

  const reportStyleChange = (
    nextRadius: RadiusPresetKey,
    nextBorder: BorderPresetKey,
    nextBg: BgPresetKey,
    nextFit: FitMode,
    nextUseSample: boolean
  ) => {
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          asset: nextUseSample ? 'sample.png' : 'app-icon.png',
          backgroundColor: BG_PRESETS[nextBg].color,
          borderColor: BORDER_PRESETS[nextBorder].borderColor,
          borderWidth: BORDER_PRESETS[nextBorder].borderWidth,
          contentFit: nextFit,
          radiusStyle: RADIUS_PRESETS[nextRadius].style,
        },
        null,
        2
      ),
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          backgroundColor: bgConfig.color,
          borderColor: borderConfig.borderColor,
          borderWidth: borderConfig.borderWidth,
          contentFit,
          event: 'onLoad',
          height: event.source.height,
          radiusStyle: radiusConfig.style,
          width: event.source.width,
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
          error: event.error,
          event: 'onError',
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
            预览区域以 180×180 正方形尺寸直接给 Image 设置 style 圆角、边框与背景色（不依赖外层 View overflow 裁剪）。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 依次切换统一 borderRadius（0 / 24 / 90 正圆）与各角独立圆角（对角独立、四角不对称）。
          </Text>
          <Text style={styles.specText}>
            2. 切换 borderWidth 与 borderColor，确认边框紧贴圆角轮廓无锯齿或溢出。
          </Text>
          <Text style={styles.specText}>
            3. 切换 contentFit=&quot;contain&quot; 与 sample.png，并切换 backgroundColor，观察留白背景色被圆角正确裁剪。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 图片内容与背景色均严格按统一/各角独立圆角裁剪，无直角溢出现象。
          </Text>
          <Text style={styles.specText}>
            • borderWidth / borderColor 描边完整包裹圆角边缘，backgroundColor 在透明/留白处正确显现。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <Image
            contentFit={contentFit}
            onError={handleError}
            onLoad={handleLoad}
            source={useSample ? samplePng : appIconPng}
            style={activeImageStyle}
          />
          <Text style={styles.caption}>
            180×180 Image 直接应用样式 · {radiusConfig.label} · {borderConfig.label}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>圆角裁剪（统一 / 各角独立）</Text>
        <ActionRow>
          {RADIUS_ORDER.map(key => (
            <ActionButton
              key={key}
              label={RADIUS_PRESETS[key].label}
              onPress={() => {
                setRadiusKey(key);
                reportStyleChange(key, borderKey, bgKey, contentFit, useSample);
              }}
              tone={radiusKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>边框宽度与颜色</Text>
        <ActionRow>
          {BORDER_ORDER.map(key => (
            <ActionButton
              key={key}
              label={BORDER_PRESETS[key].label}
              onPress={() => {
                setBorderKey(key);
                reportStyleChange(radiusKey, key, bgKey, contentFit, useSample);
              }}
              tone={borderKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>背景色（backgroundColor）</Text>
        <ActionRow>
          {BG_ORDER.map(key => (
            <ActionButton
              key={key}
              label={BG_PRESETS[key].label}
              onPress={() => {
                setBgKey(key);
                reportStyleChange(radiusKey, borderKey, key, contentFit, useSample);
              }}
              tone={bgKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>适配与图片源（contain 可观察背景色）</Text>
        <ActionRow>
          <ActionButton
            label="fit: cover"
            onPress={() => {
              setContentFit('cover');
              reportStyleChange(radiusKey, borderKey, bgKey, 'cover', useSample);
            }}
            tone={contentFit === 'cover' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="fit: contain"
            onPress={() => {
              setContentFit('contain');
              reportStyleChange(radiusKey, borderKey, bgKey, 'contain', useSample);
            }}
            tone={contentFit === 'contain' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="app-icon.png"
            onPress={() => {
              setUseSample(false);
              reportStyleChange(radiusKey, borderKey, bgKey, contentFit, false);
            }}
            tone={!useSample ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="sample.png"
            onPress={() => {
              setUseSample(true);
              reportStyleChange(radiusKey, borderKey, bgKey, contentFit, true);
            }}
            tone={useSample ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="圆角配置" value={JSON.stringify(radiusConfig.style)} />
        <DataRow
          label="边框配置"
          value={`width=${borderConfig.borderWidth}, color=${borderConfig.borderColor}`}
        />
        <DataRow label="backgroundColor" value={bgConfig.color} />
        <DataRow label="contentFit" value={contentFit} />
        <CaseResult state={result} expected="人工确认圆角裁剪、边框与背景色组合效果。" manual />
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
    gap: 10,
    padding: 18,
  },
  caption: {
    color: '#6B7280',
    fontSize: 12,
  },
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
});
