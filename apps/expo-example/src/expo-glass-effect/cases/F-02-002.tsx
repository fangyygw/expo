import { GlassView, type GlassEffectStyleConfig, type GlassStyle } from 'expo-glass-effect';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GlassBackdropScene, GlassSpecPanel } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import { assertCondition, getGlassEffectNativeModule } from '../helpers';

type AnimationPreset = {
  id: string;
  label: string;
  animate: boolean;
  animationDuration?: number;
  desc: string;
};

const ANIMATION_PRESETS: readonly AnimationPreset[] = [
  { id: 'off', label: '关闭动画', animate: false, desc: 'animate=false（立即切换）' },
  { id: 'default', label: '默认时长', animate: true, desc: 'animate=true, duration=undefined（ArkUI 默认 1000ms）' },
  { id: 'fast', label: '0.25s 快速', animate: true, animationDuration: 0.25, desc: 'animate=true, 0.25s → 250ms' },
  { id: 'slow', label: '0.8s 慢速', animate: true, animationDuration: 0.8, desc: 'animate=true, 0.8s → 800ms' },
  { id: 'zero', label: '0s 边界', animate: true, animationDuration: 0, desc: 'animate=true, 0s → 0ms' },
  { id: 'neg', label: '-1s 非法回退', animate: true, animationDuration: -1, desc: '负值忽略，回退默认 1000ms' },
  { id: 'nan', label: 'NaN 非法回退', animate: true, animationDuration: Number.NaN, desc: 'NaN 忽略，回退默认 1000ms' },
];

const STYLE_CYCLE: readonly GlassStyle[] = ['regular', 'none', 'clear'];

export default function GlassAnimationConfigCase() {
  const spec = glassEffectCases['F-02-002'];
  const { state, run } = useCaseResult();
  const [preset, setPreset] = useState<AnimationPreset>(ANIMATION_PRESETS[2]!);
  const [styleIndex, setStyleIndex] = useState(0);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  const currentStyle = STYLE_CYCLE[styleIndex] ?? 'regular';
  const styleConfig: GlassEffectStyleConfig = {
    style: currentStyle,
    animate: preset.animate,
    animationDuration:
      Platform.OS === 'ios' && typeof preset.animationDuration === 'number' && !Number.isFinite(preset.animationDuration)
        ? undefined
        : preset.animationDuration,
  };

  function cycleStyle(nextPreset: AnimationPreset = preset, advance = true) {
    void run(() => {
      if (Platform.OS !== 'ios' && String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('expo-glass-effect 原生玻璃视图仅支持 iOS 与 HarmonyOS，Android / Web 为普通 View 回退。');
      }
      assertCondition(getGlassEffectNativeModule() !== null, '未检测到 ExpoGlassEffect 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'GlassView 尚未完成有效非零尺寸布局。'
      );
      const nextIndex = advance ? (styleIndex + 1) % STYLE_CYCLE.length : styleIndex;
      const targetStyle = STYLE_CYCLE[nextIndex] ?? 'regular';
      setPreset(nextPreset);
      setStyleIndex(nextIndex);
      return [
        `已应用配置：style="${targetStyle}", animate=${String(nextPreset.animate)}, duration=${String(nextPreset.animationDuration)}（${nextPreset.desc}）`,
        `GlassView onLayout：${Math.round(layout.width)}×${Math.round(layout.height)}`,
      ].join('\n');
    });
  }

  return (
    <>
      <GlassSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <GlassBackdropScene height={260}>
          <GlassView
            glassEffectStyle={styleConfig}
            style={styles.glassCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={styles.eyebrow}>GLASS STYLE CONFIG</Text>
            <Text style={styles.cardTitle}>
              {currentStyle} · {preset.label}
            </Text>
            <Text style={styles.cardMeta}>{preset.desc}</Text>
          </GlassView>
        </GlassBackdropScene>

        <ActionRow>
          <ActionButton
            label={`切换样式（当前 ${currentStyle}）`}
            onPress={() => cycleStyle(preset, true)}
          />
        </ActionRow>

        <ActionRow>
          {ANIMATION_PRESETS.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={preset.id === item.id ? 'primary' : 'secondary'}
              onPress={() => cycleStyle(item, true)}
            />
          ))}
        </ActionRow>

        <DataRow label="style" value={currentStyle} />
        <DataRow label="animate" value={String(preset.animate)} />
        <DataRow label="animationDuration (s)" value={String(preset.animationDuration)} />
        <Note>
          上游 animationDuration 单位为秒，HarmonyOS 端按 ×1000 毫秒传入 getUIContext().animateTo；首帧挂载直接生效不播动画。
        </Note>
      </Panel>
      <Panel eyebrow="Result">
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
  glassCard: {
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
  eyebrow: {
    color: '#FFCC00',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
