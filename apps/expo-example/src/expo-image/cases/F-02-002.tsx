import { CaseResult } from '@/src/registry';
import { Image, type ImageContentFit } from 'expo-image';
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

type BoxPresetKey = 'wideLarge' | 'tallNarrow' | 'compactSmall';

const FIT_MODES: { description: string; mode: ImageContentFit }[] = [
  {
    description: '保持宽高比填满容器，超出部分裁剪',
    mode: 'cover',
  },
  {
    description: '保持宽高比完整缩放至容器内，可能留白',
    mode: 'contain',
  },
  {
    description: '拉伸铺满整个容器，不保持原始宽高比',
    mode: 'fill',
  },
  {
    description: '保持原图尺寸不缩放并居中（超界裁剪）',
    mode: 'none',
  },
  {
    description: '取 none 与 contain 中较小尺寸（仅缩小不放大）',
    mode: 'scale-down',
  },
];

const BOX_PRESETS: Record<BoxPresetKey, { height: number; label: string; width: number }> = {
  wideLarge: { height: 160, label: '宽大容器 (280×160)', width: 280 },
  tallNarrow: { height: 190, label: '竖高容器 (120×190)', width: 120 },
  compactSmall: { height: 72, label: '紧凑小容器 (100×72)', width: 100 },
};

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '已应用适配模式' };
  if (phase === 'error') return { tone: 'danger', text: '异常' };
  if (phase === 'running') return { tone: 'signal', text: '切换中' };
  return { tone: 'neutral', text: '待切换' };
}

export default function F02002() {
  const [fitMode, setFitMode] = useState<ImageContentFit>('scale-down');
  const [boxKey, setBoxKey] = useState<BoxPresetKey>('wideLarge');
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'success',
    output: JSON.stringify(
      {
        placeholder: 'sample.png (160×96)',
        placeholderContentFit: 'scale-down',
        source: null,
        container: { height: 160, width: 280 },
      },
      null,
      2
    ),
  });

  const currentBox = BOX_PRESETS[boxKey];
  const currentFitMeta = FIT_MODES.find(item => item.mode === fitMode);

  const handleUpdate = (nextFit: ImageContentFit, nextBox: BoxPresetKey) => {
    setFitMode(nextFit);
    setBoxKey(nextBox);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          placeholder: 'sample.png (160×96)',
          placeholderContentFit: nextFit,
          source: null,
          container: {
            height: BOX_PRESETS[nextBox].height,
            width: BOX_PRESETS[nextBox].width,
          },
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
            内置本地静态图 assets/image/sample.png（原始尺寸 160×96），将其作为 placeholder 并将 source 固定为 null。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>1. 在宽大容器 (280×160) 下依次点击 cover / contain / fill / none / scale-down。</Text>
          <Text style={styles.specText}>2. 观察 contain（放大贴边）与 scale-down / none（保持原尺寸不放大）的视觉差异。</Text>
          <Text style={styles.specText}>3. 切换到「竖高容器」与「紧凑小容器」，继续对比五种 placeholderContentFit 效果。</Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>• cover 等比铺满并裁剪；contain 等比完整显示；fill 拉伸填满容器。</Text>
          <Text style={styles.specText}>• none 保持原始像素尺寸居中；scale-down 在大容器中不放大，在小容器中同 contain 缩小完整显示。</Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewStage}>
          <View
            style={[
              styles.placeholderFrame,
              { height: currentBox.height, width: currentBox.width },
            ]}
          >
            <Image
              placeholder={samplePng}
              placeholderContentFit={fitMode}
              source={null}
              style={styles.previewImage}
            />
          </View>
        </View>

        <Text style={styles.sectionLabel}>1. 切换 placeholderContentFit</Text>
        <ActionRow>
          {FIT_MODES.map(item => (
            <ActionButton
              key={item.mode}
              label={item.mode}
              onPress={() => handleUpdate(item.mode, boxKey)}
              tone={fitMode === item.mode ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>2. 切换预览容器尺寸（辅助观察差异）</Text>
        <ActionRow>
          <ActionButton
            label={BOX_PRESETS.wideLarge.label}
            onPress={() => handleUpdate(fitMode, 'wideLarge')}
            tone={boxKey === 'wideLarge' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={BOX_PRESETS.tallNarrow.label}
            onPress={() => handleUpdate(fitMode, 'tallNarrow')}
            tone={boxKey === 'tallNarrow' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label={BOX_PRESETS.compactSmall.label}
            onPress={() => handleUpdate(fitMode, 'compactSmall')}
            tone={boxKey === 'compactSmall' ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="placeholderContentFit" value={fitMode} />
        <DataRow label="适配行为说明" value={currentFitMeta?.description ?? '-'} />
        <DataRow label="容器尺寸" value={`${currentBox.width} × ${currentBox.height}`} />
        <DataRow label="placeholder 资源" value="sample.png（160 × 96）" />
        <DataRow label="source" value="null" />
        <CaseResult state={result} expected="人工对比五种 placeholderContentFit 的裁剪、缩放和留白。" manual />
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
    minHeight: 214,
    padding: 12,
  },
  placeholderFrame: {
    backgroundColor: '#DBEAFE',
    borderColor: '#2563EB',
    borderRadius: 8,
    borderWidth: 2,
    overflow: 'hidden',
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
});
