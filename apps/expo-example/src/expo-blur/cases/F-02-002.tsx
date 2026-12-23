import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel, useBlurBackdrop } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

type BoundaryCase = {
  id: string;
  label: string;
  value: number;
  expectedBehavior: string;
};

const BOUNDARY_CASES: readonly BoundaryCase[] = [
  { id: 'base', label: '基线 60', value: 60, expectedBehavior: '正常 60 模糊（作为对照基线）' },
  { id: 'neg', label: '-20（钳制 0）', value: -20, expectedBehavior: '钳制为 0（BlurStyle.NONE 无模糊）' },
  { id: 'over', label: '150（钳制 100）', value: 150, expectedBehavior: '钳制为 100（最强模糊）' },
  { id: 'nan', label: 'NaN（忽略）', value: Number.NaN, expectedBehavior: '非有限值被原生忽略，保留上一有效值' },
  { id: 'inf', label: 'Infinity（忽略）', value: Number.POSITIVE_INFINITY, expectedBehavior: '非有限值被原生忽略，保留上一有效值' },
  { id: 'ninf', label: '-Infinity（忽略）', value: Number.NEGATIVE_INFINITY, expectedBehavior: '非有限值被原生忽略，保留上一有效值' },
];

export default function BlurIntensityBoundaryCase() {
  const spec = blurCases['F-02-002'];
  const { state, run } = useCaseResult();
  const { targetRef, blurProps } = useBlurBackdrop();
  const [selected, setSelected] = useState<BoundaryCase>(BOUNDARY_CASES[0]!);
  const [lastValid, setLastValid] = useState<number>(60);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function applyBoundary(item: BoundaryCase) {
    void run(() => {
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'BlurView 尚未完成有效非零尺寸布局。'
      );
      setSelected(item);
      if (Number.isFinite(item.value)) {
        const clamped = Math.min(100, Math.max(0, item.value));
        setLastValid(clamped);
        return [
          `[前置检查通过] BlurView 尺寸 ${Math.round(layout.width)}×${Math.round(layout.height)}`,
          `传入 intensity=${String(item.value)} → ${Platform.OS === 'android' ? '示例在 JS 中' : '原生'}钳制为 ${clamped}（${item.expectedBehavior}），请目视核对。`,
        ].join('\n');
      }
      return [
        `[前置检查通过] BlurView 尺寸 ${Math.round(layout.width)}×${Math.round(layout.height)}`,
        String(Platform.OS) === 'harmony'
          ? `传入非有限值 intensity=${String(item.value)} → 原生层忽略更新并维持此前有效强度 ${lastValid}，请目视核对模糊未突变。`
          : `选择非有限值 intensity=${String(item.value)} → 非 HarmonyOS 平台已在 JS 侧钳制回退为上一有效值 ${lastValid}，避免原生浮点转换器异常。`,
      ].join('\n');
    });
  }

  const renderedIntensity =
    Platform.OS === 'android' || (String(Platform.OS) !== 'harmony' && !Number.isFinite(selected.value))
      ? lastValid
      : selected.value;

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurBackdropScene targetRef={targetRef} height={260}>
          <BlurView
            {...blurProps}
            intensity={renderedIntensity}
            tint="default"
            style={styles.blurCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={styles.cardLabel}>INTENSITY BOUNDARY</Text>
            <Text style={styles.cardTitle}>传入值：{String(selected.value)}</Text>
            <Text style={styles.cardMeta}>预期生效强度：{lastValid}</Text>
          </BlurView>
        </BlurBackdropScene>

        <ActionRow>
          {BOUNDARY_CASES.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={selected.id === item.id ? 'primary' : 'secondary'}
              onPress={() => applyBoundary(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="传入 intensity" value={String(selected.value)} />
        <DataRow label="预期生效值" value={String(lastValid)} />
        <DataRow
          label="预期 ArkUI 状态"
          value={lastValid === 0 ? 'BlurStyle.NONE (scale=0.00)' : `COMPONENT_REGULAR (scale=${(lastValid / 100).toFixed(2)})`}
        />
        <Note>
          先点「基线 60」建立明显模糊，再分别点「-20」「150」核对钳制，以及点「NaN / Infinity / -Infinity」核对忽略后仍保持 60 模糊。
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
  blurCard: {
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 16,
    borderWidth: 1,
    bottom: 20,
    gap: 6,
    left: 16,
    overflow: 'hidden',
    padding: 18,
    position: 'absolute',
    right: 16,
  },
  cardLabel: {
    color: '#FFCC00',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 12,
  },
});
