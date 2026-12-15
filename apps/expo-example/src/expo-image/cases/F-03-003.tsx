import { CaseResult } from '@/src/registry';
import {
  Image,
  type ImageContentFit,
  type ImageContentPositionObject,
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

type PresetKey = 'pxTopLeft' | 'pxBottomRight' | 'pct1020' | 'pct5050' | 'pct8080';
type FitMode = Extract<ImageContentFit, 'none' | 'contain'>;

const POSITION_PRESETS: Record<
  PresetKey,
  { desc: string; label: string; unitType: string; value: ImageContentPositionObject }
> = {
  pxTopLeft: {
    desc: '距上边缘 12pt、左边缘 16pt',
    label: '{ top: 12, left: 16 }',
    unitType: '逻辑像素 (number)',
    value: { left: 16, top: 12 },
  },
  pxBottomRight: {
    desc: '距下边缘 12pt、右边缘 16pt',
    label: '{ bottom: 12, right: 16 }',
    unitType: '逻辑像素 (number)',
    value: { bottom: 12, right: 16 },
  },
  pct1020: {
    desc: '垂直 10%、水平 20% 相对偏移',
    label: '{ top: "10%", left: "20%" }',
    unitType: '百分比 (string)',
    value: { left: '20%', top: '10%' },
  },
  pct5050: {
    desc: '垂直 50%、水平 50%（居中）',
    label: '{ top: "50%", left: "50%" }',
    unitType: '百分比 (string)',
    value: { left: '50%', top: '50%' },
  },
  pct8080: {
    desc: '垂直 80%、水平 80% 偏右下位置',
    label: '{ top: "80%", left: "80%" }',
    unitType: '百分比 (string)',
    value: { left: '80%', top: '80%' },
  },
};

const PRESET_ORDER: PresetKey[] = [
  'pxTopLeft',
  'pxBottomRight',
  'pct1020',
  'pct5050',
  'pct8080',
];

function getStatusMeta(phase: AsyncResultState['phase']): {
  tone: 'neutral' | 'signal' | 'success' | 'danger';
  text: string;
} {
  if (phase === 'success') return { tone: 'success', text: '已应用坐标' };
  if (phase === 'error') return { tone: 'danger', text: '加载失败' };
  if (phase === 'running') return { tone: 'signal', text: '加载中' };
  return { tone: 'neutral', text: '待触发' };
}

export default function F03003() {
  const [presetKey, setPresetKey] = useState<PresetKey>('pxTopLeft');
  const [contentFit, setContentFit] = useState<FitMode>('none');
  const [loadInfo, setLoadInfo] = useState<{
    height?: number;
    width?: number;
  }>({});
  const [result, setResult] = useState<AsyncResultState>({
    phase: 'idle',
  });

  const current = POSITION_PRESETS[presetKey];

  const handleSelectPreset = (key: PresetKey) => {
    setPresetKey(key);
    const next = POSITION_PRESETS[key];
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'setContentPositionObject',
          contentFit,
          contentPosition: next.value,
          description: next.desc,
          unitType: next.unitType,
        },
        null,
        2
      ),
    });
  };

  const handleSelectFit = (nextFit: FitMode) => {
    setContentFit(nextFit);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          action: 'setContentFit',
          contentFit: nextFit,
          contentPosition: current.value,
        },
        null,
        2
      ),
    });
  };

  const handleLoad = (event: ImageLoadEventData) => {
    const info = {
      height: event.source.height,
      width: event.source.width,
    };
    setLoadInfo(info);
    setResult({
      phase: 'success',
      output: JSON.stringify(
        {
          contentFit,
          contentPosition: current.value,
          event: 'onLoad',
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
          contentPosition: current.value,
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
            在 200pt 高虚线容器内展示 sample.png（160×96），默认使用 contentFit=&quot;none&quot; 以便清晰观测坐标偏移。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            1. 依次点击逻辑像素偏移：{'{ top: 12, left: 16 }'} 与 {'{ bottom: 12, right: 16 }'}。
          </Text>
          <Text style={styles.specText}>
            2. 依次点击百分比坐标：10%/20%、50%/50%、80%/80%，观察图片相对余量空间的定位移动。
          </Text>
          <Text style={styles.specText}>
            3. 可切换 contentFit 为 contain，确认不同适配模式下对象坐标依然生效。
          </Text>
        </View>

        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>
            • 数值形式按逻辑像素从指定边缘精确留出间距；百分比按 (容器尺寸 - 图片尺寸) 比例偏移。
          </Text>
          <Text style={styles.specText}>
            • {'{ top: "50%", left: "50%" }'} 应严格居中，{'{ top: "80%", left: "80%" }'} 偏向右下方。
          </Text>
        </View>
      </Panel>

      <Panel eyebrow="交互测试" title="操作与预览">
        <View style={styles.previewBox}>
          <View style={styles.imageFrame}>
            <Image
              contentFit={contentFit}
              contentPosition={current.value}
              onError={handleError}
              onLoad={handleLoad}
              source={samplePng}
              style={styles.previewImage}
            />
          </View>
          <Text style={styles.caption}>
            当前坐标：{JSON.stringify(current.value)} · {current.desc}
          </Text>
        </View>

        <Text style={styles.sectionLabel}>对象坐标预设（像素 / 百分比）</Text>
        <ActionRow>
          {PRESET_ORDER.map(key => (
            <ActionButton
              key={key}
              label={POSITION_PRESETS[key].label}
              onPress={() => handleSelectPreset(key)}
              tone={presetKey === key ? 'primary' : 'secondary'}
            />
          ))}
        </ActionRow>

        <Text style={styles.sectionLabel}>contentFit 辅助切换</Text>
        <ActionRow>
          <ActionButton
            label="fit: none"
            onPress={() => handleSelectFit('none')}
            tone={contentFit === 'none' ? 'primary' : 'secondary'}
          />
          <ActionButton
            label="fit: contain"
            onPress={() => handleSelectFit('contain')}
            tone={contentFit === 'contain' ? 'primary' : 'secondary'}
          />
        </ActionRow>
      </Panel>

      <Panel eyebrow="Result" title="执行结果">
        <Tag tone={status.tone}>{status.text}</Tag>
        <DataRow label="contentPosition" value={JSON.stringify(current.value)} />
        <DataRow label="坐标类型" value={current.unitType} />
        <DataRow label="contentFit" value={contentFit} />
        <DataRow
          label="图片尺寸"
          value={
            loadInfo.width && loadInfo.height ? `${loadInfo.width} × ${loadInfo.height}` : '-'
          }
        />
        <CaseResult state={result} expected="人工确认像素偏移、百分比偏移和居中结果。" manual />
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
    gap: 8,
  },
  imageFrame: {
    backgroundColor: '#E5E7EB',
    borderColor: '#64748B',
    borderRadius: 10,
    borderStyle: 'dashed',
    borderWidth: 1.5,
    height: 200,
    overflow: 'hidden',
    width: '100%',
  },
  previewImage: {
    height: '100%',
    width: '100%',
  },
  caption: {
    color: '#6B7280',
    fontSize: 12,
    lineHeight: 18,
  },
  sectionLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
  },
});
