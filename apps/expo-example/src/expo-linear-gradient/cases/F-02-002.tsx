import { LinearGradient, type LinearGradientPoint } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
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
  visualHint: string;
};

const SPAN_PRESETS: readonly SpanPreset[] = [
  {
    id: 'extended',
    label: '水平延伸 (-0.5 → 1.5)',
    start: { x: -0.5, y: 0.5 },
    end: { x: 1.5, y: 0.5 },
    summary: '(-0.5, 0.5) → (1.5, 0.5)（2 倍视图宽度渐变轴）',
    visualHint: '视图仅截取 25%~75% 色段，左右两端明显比标准条柔和',
  },
  {
    id: 'wide',
    label: '超宽延伸 (-1 → 2)',
    start: { x: -1, y: 0.5 },
    end: { x: 2, y: 0.5 },
    summary: '(-1, 0.5) → (2, 0.5)（3 倍宽度，过渡更舒缓）',
    visualHint: '视图仅截取 33%~67% 色段，左右边缘接近柔和过渡色',
  },
  {
    id: 'diagExt',
    label: '对角延伸 (-0.3 → 1.3)',
    start: [-0.3, -0.3],
    end: [1.3, 1.3],
    summary: '[-0.3, -0.3] → [1.3, 1.3]（视图外对角轴）',
    visualHint: '对角方向截取 19%~81% 色段，角落柔和过渡',
  },
  {
    id: 'shifted',
    label: '偏心外推 (0.5 → 1.8)',
    start: { x: 0.5, y: 0.5 },
    end: { x: 1.8, y: 0.5 },
    summary: '(0.5, 0.5) → (1.8, 0.5)（左半纯红，右半开始渐绿）',
    visualHint: '左半保持纯红，右半平滑过渡至约 38% 绿度（右缘仍偏暖非纯绿）',
  },
];

export default function LinearGradientOutOfBoundsPointsCase() {
  const spec = linearGradientCases['F-02-002'];
  const { state, run } = useCaseResult();
  const [preset, setPreset] = useState<SpanPreset>(SPAN_PRESETS[0]!);
  const [refLayout, setRefLayout] = useState<{ width: number; height: number } | null>(null);
  const [previewLayout, setPreviewLayout] = useState<{ width: number; height: number } | null>(null);

  function selectPreset(next: SpanPreset) {
    void run(() => {
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      assertCondition(
        refLayout !== null && refLayout.width > 0 && refLayout.height > 0,
        '标准对照渐变条尚未完成有效非零尺寸布局。'
      );
      assertCondition(
        previewLayout !== null && previewLayout.width > 0 && previewLayout.height > 0,
        '视图外端点测试卡片尚未完成有效非零尺寸布局。'
      );
      setPreset(next);
      return [
        `前置断言通过：对照条 ${Math.round(refLayout.width)}×${Math.round(refLayout.height)}，测试卡 ${Math.round(previewLayout.width)}×${Math.round(previewLayout.height)}`,
        `已切换视图外端点「${next.label}」：${next.summary}`,
        `目视核对要点：${next.visualHint}`,
      ].join('\n');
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
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setRefLayout({ width, height });
          }}
        >
          <Text style={styles.cardLabel}>标准对照：(0, 0.5) → (1, 0.5)（纯红 → 纯绿）</Text>
        </LinearGradient>

        <LinearGradient
          colors={['#FF453A', '#34C759']}
          start={preset.start}
          end={preset.end}
          style={styles.preview}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setPreviewLayout({ width, height });
          }}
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
          HarmonyOS 原生将超出 [0, 1] 边界的渐变轴精确投影并按 RGBA 插值裁剪到视图区间，使视图准确显示对应中段色带，与 iOS/Android 行为一致。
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
