import { LinearGradient, type LinearGradientPoint } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

type SpanPreset = {
  id: string;
  label: string;
  start: LinearGradientPoint;
  end: LinearGradientPoint;
  summary: string;
};

const SPAN_PRESETS: readonly SpanPreset[] = [
  {
    id: 'extended',
    label: '水平延伸 (-0.5 → 1.5)',
    start: { x: -0.5, y: 0.5 },
    end: { x: 1.5, y: 0.5 },
    summary: '(-0.5, 0.5) → (1.5, 0.5)（2 倍视图宽度渐变轴）',
  },
  {
    id: 'wide',
    label: '超宽延伸 (-1 → 2)',
    start: { x: -1, y: 0.5 },
    end: { x: 2, y: 0.5 },
    summary: '(-1, 0.5) → (2, 0.5)（3 倍宽度，过渡更舒缓）',
  },
  {
    id: 'diagExt',
    label: '对角延伸 (-0.3 → 1.3)',
    start: [-0.3, -0.3],
    end: [1.3, 1.3],
    summary: '[-0.3, -0.3] → [1.3, 1.3]（视图外对角轴）',
  },
  {
    id: 'shifted',
    label: '偏心外推 (0.5 → 1.8)',
    start: { x: 0.5, y: 0.5 },
    end: { x: 1.8, y: 0.5 },
    summary: '(0.5, 0.5) → (1.8, 0.5)（左半保持起点红，右半开始渐绿）',
  },
];

export default function LinearGradientOutOfBoundsPointsCase() {
  const spec = linearGradientCases['F-02-002'];
  const { state, run } = useCaseResult();
  const [preset, setPreset] = useState<SpanPreset>(SPAN_PRESETS[0]!);

  function selectPreset(next: SpanPreset) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 线性渐变视图外端点坐标。');
      }
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      setPreset(next);
      return `已切换视图外端点「${next.label}」：${next.summary}，请与上方标准 (0, 0.5) → (1, 0.5) 渐变对照。`;
    });
  }

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={['#FF453A', '#34C759']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.reference}
        >
          <Text style={styles.cardLabel}>标准对照：(0, 0.5) → (1, 0.5)</Text>
        </LinearGradient>

        <LinearGradient
          colors={['#FF453A', '#34C759']}
          start={preset.start}
          end={preset.end}
          style={styles.preview}
        >
          <Text style={styles.cardLabel}>{preset.label}</Text>
          <Text style={styles.cardSub}>{preset.summary}</Text>
        </LinearGradient>

        <ActionRow>
          {SPAN_PRESETS.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={preset.id === item.id ? 'primary' : 'secondary'}
              onPress={() => selectPreset(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="当前端点" value={preset.summary} />
        <Note>
          HarmonyOS 原生按 startPoint[0]*width / endPoint[0]*width 直接构建 Canvas 线性渐变轴，支持坐标超出 [0, 1] 范围。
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
  reference: {
    borderRadius: 12,
    height: 76,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 16,
  },
  preview: {
    borderRadius: 12,
    gap: 4,
    height: 112,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 16,
  },
  cardLabel: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '800',
  },
  cardSub: {
    color: '#1F2937',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
  },
});
