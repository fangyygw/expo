import { LinearGradient, type LinearGradientPoint } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

type DirectionPreset = {
  id: string;
  label: string;
  start?: LinearGradientPoint | null;
  end?: LinearGradientPoint | null;
  summary: string;
};

const DIRECTION_PRESETS: readonly DirectionPreset[] = [
  {
    id: 'default',
    label: '默认（缺省）',
    start: undefined,
    end: undefined,
    summary: '缺省 → 默认垂直 (0.5, 0) → (0.5, 1)',
  },
  {
    id: 'horizontal',
    label: '水平（对象）',
    start: { x: 0, y: 0.5 },
    end: { x: 1, y: 0.5 },
    summary: '{ x: 0, y: 0.5 } → { x: 1, y: 0.5 }',
  },
  {
    id: 'vertical',
    label: '反向垂直（对象）',
    start: { x: 0.5, y: 1 },
    end: { x: 0.5, y: 0 },
    summary: '{ x: 0.5, y: 1 } → { x: 0.5, y: 0 }',
  },
  {
    id: 'diag',
    label: '对角（对象）',
    start: { x: 0, y: 0 },
    end: { x: 1, y: 1 },
    summary: '{ x: 0, y: 0 } → { x: 1, y: 1 }',
  },
  {
    id: 'tuple',
    label: '反对角（数组元组）',
    start: [1, 0],
    end: [0, 1],
    summary: '[1, 0] → [0, 1]（数组元组格式）',
  },
  {
    id: 'null',
    label: 'null 恢复默认',
    start: null,
    end: null,
    summary: 'start=null, end=null → 恢复垂直 (0.5, 0) → (0.5, 1)',
  },
];

export default function LinearGradientDirectionCase() {
  const spec = linearGradientCases['F-01-002'];
  const { state, run } = useCaseResult();
  const [preset, setPreset] = useState<DirectionPreset>(DIRECTION_PRESETS[0]!);

  function selectPreset(next: DirectionPreset) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 线性渐变方向与端点格式。');
      }
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      setPreset(next);
      return `已切换方向预设「${next.label}」：${next.summary}，请核对渐变走向（红 → 黄 → 蓝）。`;
    });
  }

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={['#FF453A', '#FFD60A', '#0A84FF']}
          start={preset.start}
          end={preset.end}
          style={styles.preview}
        >
          <Text style={styles.previewLabel}>DIRECTION · {preset.label}</Text>
          <Text style={styles.previewTitle}>红 → 黄 → 蓝</Text>
          <Text style={styles.previewSub}>{preset.summary}</Text>
        </LinearGradient>

        <ActionRow>
          {DIRECTION_PRESETS.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={preset.id === item.id ? 'primary' : 'secondary'}
              onPress={() => selectPreset(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="当前预设" value={preset.label} />
        <DataRow label="start → end" value={preset.summary} />
        <Note>
          start 与 end 同时支持对象 {'{ x, y }'} 与数组元组 [x, y]；缺省或传 null 时均按默认垂直方向 (0.5, 0) → (0.5, 1) 绘制。
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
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
    borderRadius: 16,
    gap: 6,
    height: 180,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    padding: 18,
  },
  previewLabel: {
    color: '#111827',
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  previewTitle: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '800',
  },
  previewSub: {
    color: '#1F2937',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
  },
});
