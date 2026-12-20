import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, View, type ColorValue } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

type PalettePreset = {
  id: string;
  label: string;
  colors: readonly [ColorValue, ColorValue, ...ColorValue[]];
  summary: string;
};

const PALETTES: readonly PalettePreset[] = [
  {
    id: 'two',
    label: '2 色基础',
    colors: ['#FF5F6D', '#FFC371'],
    summary: '#FF5F6D → #FFC371',
  },
  {
    id: 'three',
    label: '3 色过渡',
    colors: ['#FFB000', '#72D8FF', '#7B61FF'],
    summary: '#FFB000 → #72D8FF → #7B61FF',
  },
  {
    id: 'five',
    label: '5 色光谱',
    colors: ['#FF3B30', '#FFCC00', '#34C759', '#007AFF', '#AF52DE'],
    summary: '红 → 黄 → 绿 → 蓝 → 紫（5 stops）',
  },
  {
    id: 'named',
    label: '命名色与 rgba',
    colors: ['crimson', 'rgba(255, 204, 0, 0.9)', 'dodgerblue'],
    summary: 'crimson → rgba(255,204,0,0.9) → dodgerblue',
  },
];

export default function LinearGradientColorsAndAlphaCase() {
  const spec = linearGradientCases['F-01-003'];
  const { state, run } = useCaseResult();
  const [palette, setPalette] = useState<PalettePreset>(PALETTES[2]!);
  const [multiLayout, setMultiLayout] = useState<{ width: number; height: number } | null>(null);
  const [alphaLayout, setAlphaLayout] = useState<{ width: number; height: number } | null>(null);

  function selectPalette(next: PalettePreset) {
    void run(() => {
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      assertCondition(
        multiLayout !== null && multiLayout.width > 0 && multiLayout.height > 0,
        '多色渐变卡片尚未完成有效非零尺寸布局。'
      );
      assertCondition(
        alphaLayout !== null && alphaLayout.width > 0 && alphaLayout.height > 0,
        '透明渐变卡片尚未完成有效非零尺寸布局。'
      );
      setPalette(next);
      return [
        `前置断言通过：多色卡 ${Math.round(multiLayout.width)}×${Math.round(multiLayout.height)}，透明卡 ${Math.round(alphaLayout.width)}×${Math.round(alphaLayout.height)}`,
        `已切换色板「${next.label}」（${next.colors.length} 色：${next.summary}）`,
        '目视核对要点：上方多色平滑过渡无断层；下方卡片从顶部实色蓝平滑淡出至底部 transparent，底纹条纹与文字清晰透出。',
      ].join('\n');
    });
  }

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={palette.colors}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.multiCard}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setMultiLayout({ width, height });
          }}
        >
          <Text style={styles.cardLabel}>{palette.label}</Text>
          <Text style={styles.cardSub}>{palette.summary}</Text>
        </LinearGradient>

        <View style={styles.alphaHost}>
          <View style={[StyleSheet.absoluteFill, styles.stripeRow]}>
            {Array.from({ length: 8 }, (_, index) => (
              <View
                key={index}
                style={[styles.stripe, index % 2 === 0 ? styles.stripeDark : styles.stripeLight]}
              />
            ))}
          </View>
          <Text style={styles.alphaBackdropText}>底层参考文字 · ALPHA BLEND CHECK</Text>
          <LinearGradient
            colors={['rgba(0, 122, 255, 0.95)', 'rgba(0, 122, 255, 0.35)', 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, styles.alphaOverlay]}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setAlphaLayout({ width, height });
            }}
          >
            <Text style={styles.alphaOverlayTitle}>顶部实色蓝 → 底部 transparent 淡出</Text>
          </LinearGradient>
        </View>

        <ActionRow>
          {PALETTES.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={palette.id === item.id ? 'primary' : 'secondary'}
              onPress={() => selectPalette(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="当前色板" value={palette.label} />
        <DataRow label="颜色数量" value={String(palette.colors.length)} />
        <Note>
          颜色在 JS 侧经 processColor 转为 ARGB 数值，HarmonyOS 原生 ArkUI 渐变视图按 #AARRGGBB 渲染；下方透明层应平滑透出底层黑白条纹与文字。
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
  multiCard: {
    borderRadius: 14,
    gap: 6,
    height: 120,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 18,
  },
  cardLabel: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cardSub: {
    color: '#F9FAFB',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
  },
  alphaHost: {
    borderRadius: 14,
    height: 136,
    overflow: 'hidden',
    position: 'relative',
  },
  stripeRow: {
    flexDirection: 'row',
  },
  stripe: {
    flex: 1,
  },
  stripeDark: {
    backgroundColor: '#1F2937',
  },
  stripeLight: {
    backgroundColor: '#F3F4F6',
  },
  alphaBackdropText: {
    bottom: 14,
    color: '#D97706',
    fontFamily: 'monospace',
    fontSize: 13,
    fontWeight: '900',
    left: 16,
    position: 'absolute',
  },
  alphaOverlay: {
    padding: 16,
  },
  alphaOverlayTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
