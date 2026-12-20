import { LinearGradient, type LinearGradientProps } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

type EdgeCaseItem = {
  id: string;
  label: string;
  props: {
    colors: unknown;
    locations?: unknown;
    start?: unknown;
    end?: unknown;
  };
  behavior: string;
};

const EDGE_CASES: readonly EdgeCaseItem[] = [
  {
    id: 'baseline',
    label: '暖色基线（合法）',
    props: {
      colors: ['#FF5F6D', '#FFC371'],
      locations: null,
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    behavior: '正常绘制红 → 黄水平渐变，作为后续非法输入对比基线',
  },
  {
    id: 'one-color',
    label: '仅 1 色（拒绝保留）',
    props: {
      colors: ['#248A3D'],
      locations: null,
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    behavior: '少于 2 色，原生拒绝重绘并保留上一帧有效渐变不崩溃',
  },
  {
    id: 'loc-longer',
    label: 'locations 偏长（截断）',
    props: {
      colors: ['#10B981', '#0EA5E9'],
      locations: [0, 0.5, 1],
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    behavior: 'JS 层警告并截断为 [0, 0.5] 后正常绘制绿 → 蓝渐变',
  },
  {
    id: 'loc-shorter',
    label: 'locations 偏短（拒绝）',
    props: {
      colors: ['#FF3B30', '#FFCC00', '#34C759'],
      locations: [0, 0.5],
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    behavior: '长度少于 colors，原生拒绝重绘并保留上一帧有效渐变',
  },
  {
    id: 'loc-desc',
    label: 'locations 逆序（拒绝）',
    props: {
      colors: ['#AF52DE', '#FFCC00'],
      locations: [0.8, 0.2],
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    behavior: '停靠点未递增，原生拒绝重绘并保留上一帧有效渐变',
  },
  {
    id: 'loc-oob',
    label: 'locations 越界/NaN（拒绝）',
    props: {
      colors: ['#AF52DE', '#007AFF'],
      locations: [-0.2, Number.NaN],
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    behavior: '超出 [0, 1] 或非有限值，原生拒绝重绘并保留上一帧渐变',
  },
  {
    id: 'bad-point',
    label: '非法端点 [0]（回退默认）',
    props: {
      colors: ['#F59E0B', '#EC4899'],
      locations: null,
      start: [0],
      end: [1, 2, 3],
    },
    behavior: 'JS 层警告并回退默认垂直端点 (0.5, 0) → (0.5, 1) 正常绘制橙 → 粉渐变',
  },
  {
    id: 'recover',
    label: '恢复合法蓝紫渐变',
    props: {
      colors: ['#007AFF', '#7B61FF'],
      locations: [0, 1],
      start: { x: 0, y: 0.5 },
      end: { x: 1, y: 0.5 },
    },
    behavior: '合法参数应立即恢复绘制蓝 → 紫水平渐变',
  },
];

export default function LinearGradientInvalidBoundaryCase() {
  const spec = linearGradientCases['F-03-003'];
  const { state, run } = useCaseResult();
  const [selected, setSelected] = useState<EdgeCaseItem>(EDGE_CASES[0]!);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function applyEdgeCase(item: EdgeCaseItem) {
    void run(() => {
      if (
        String(Platform.OS) !== 'harmony'
        && ['one-color', 'loc-shorter', 'loc-desc', 'loc-oob'].includes(item.id)
      ) {
        throw new CaseConditionError(
          `「${item.label}」依赖 HarmonyOS 原生非法参数拦截保护；Android / iOS 端传入少于 2 色或非法 locations 可能触发原生崩溃，已在更新状态前跳过。`
        );
      }
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'LinearGradient 尚未完成有效非零尺寸布局。'
      );
      setSelected(item);
      return [
        `前置断言通过：原生模块就绪，卡片尺寸 ${Math.round(layout.width)}×${Math.round(layout.height)}`,
        `已应用边界用例「${item.label}」`,
        `目视核对要点：${item.behavior}`,
      ].join('\n');
    });
  }

  const runtimeProps = selected.props as unknown as Pick<
    LinearGradientProps,
    'colors' | 'locations' | 'start' | 'end'
  >;

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={runtimeProps.colors}
          locations={runtimeProps.locations}
          start={runtimeProps.start}
          end={runtimeProps.end}
          style={styles.preview}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setLayout({ width, height });
          }}
        >
          <Text style={styles.cardTitle}>{selected.label}</Text>
          <Text style={styles.cardSub}>{selected.behavior}</Text>
        </LinearGradient>

        <ActionRow>
          {EDGE_CASES.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={selected.id === item.id ? 'primary' : 'secondary'}
              onPress={() => applyEdgeCase(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="当前用例项" value={selected.label} />
        <DataRow label="预期行为" value={selected.behavior} />
        <Note>
          非法 colors/locations 会在原生层校验拦截并保留上一帧有效渐变不崩溃；测试完非法项后请点击「恢复合法蓝紫渐变」确认恢复绘制能力。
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
    borderRadius: 14,
    gap: 6,
    minHeight: 132,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 18,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  cardSub: {
    color: '#F9FAFB',
    fontSize: 12,
    lineHeight: 18,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
