import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { StyleSheet, Text, type ViewStyle } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel, useBlurBackdrop } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

type ShapePreset = {
  id: string;
  label: string;
  style: ViewStyle;
};

const SHAPE_PRESETS: readonly ShapePreset[] = [
  { id: 'rect', label: '直角 0', style: { borderRadius: 0 } },
  { id: 'round', label: '圆角 20', style: { borderRadius: 20 } },
  { id: 'pill', label: '大圆角 44', style: { borderRadius: 44 } },
  {
    id: 'asym',
    label: '不对称圆角',
    style: {
      borderTopLeftRadius: 32,
      borderBottomRightRadius: 32,
      borderTopRightRadius: 4,
      borderBottomLeftRadius: 4,
    },
  },
];

export default function BlurClipAndResizeCase() {
  const spec = blurCases['F-03-001'];
  const { state, run } = useCaseResult();
  const { targetRef, blurProps } = useBlurBackdrop();
  const [shape, setShape] = useState<ShapePreset>(SHAPE_PRESETS[1]!);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  const sizeText = layout ? `${Math.round(layout.width)}×${Math.round(layout.height)}` : '待测量';

  function applyUpdate(nextShape: ShapePreset, nextExpanded: boolean) {
    void run(() => {
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'BlurView 尚未完成有效非零尺寸布局。'
      );
      setShape(nextShape);
      setExpanded(nextExpanded);
      return [
        `[前置检查通过] BlurView 布局尺寸 ${sizeText}`,
        `已切换形态：${nextShape.label}，目标高度：${nextExpanded ? '展开 (160dp)' : '紧凑 (96dp)'}，请目视核对圆角裁剪与边缘贴合度。`,
      ].join('\n');
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurBackdropScene targetRef={targetRef} height={280}>
          <BlurView
            {...blurProps}
            intensity={75}
            tint="systemMaterialLight"
            style={[
              styles.blurCard,
              shape.style,
              { height: expanded ? 160 : 96 },
            ]}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={styles.cardTitle}>{shape.label}</Text>
            <Text style={styles.cardMeta}>
              {expanded ? '展开高度 160dp' : '紧凑高度 96dp'} · overflow: hidden
            </Text>
          </BlurView>
        </BlurBackdropScene>

        <ActionRow>
          {SHAPE_PRESETS.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={shape.id === item.id ? 'primary' : 'secondary'}
              onPress={() => applyUpdate(item, expanded)}
            />
          ))}
        </ActionRow>

        <ActionRow>
          <ActionButton
            label={expanded ? '切换为紧凑尺寸 (96dp)' : '切换为展开尺寸 (160dp)'}
            tone="secondary"
            onPress={() => applyUpdate(shape, !expanded)}
          />
        </ActionRow>

        <DataRow label="当前圆角预设" value={shape.label} />
        <DataRow label="BlurView onLayout" value={sizeText} />
        <Note>在 BlurView 上使用 borderRadius 时需配合 overflow: &apos;hidden&apos;，以裁剪系统模糊层边角。</Note>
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
    borderColor: 'rgba(255,255,255,0.65)',
    borderWidth: 1,
    bottom: 18,
    gap: 6,
    justifyContent: 'center',
    left: 16,
    overflow: 'hidden',
    paddingHorizontal: 18,
    position: 'absolute',
    right: 16,
  },
  cardTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#374151',
    fontFamily: 'monospace',
    fontSize: 12,
  },
});
