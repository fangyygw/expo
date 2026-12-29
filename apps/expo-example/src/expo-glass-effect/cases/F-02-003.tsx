import { GlassView } from 'expo-glass-effect';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GlassBackdropScene, GlassSpecPanel } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import { assertCondition, getGlassEffectNativeModule } from '../helpers';

type TintPreset = {
  id: string;
  label: string;
  value: string | undefined;
  note: string;
};

const TINT_PRESETS: readonly TintPreset[] = [
  { id: 'none', label: '无染色', value: undefined, note: 'undefined → Color.Transparent' },
  { id: 'hex', label: '#66CCFF', value: '#66CCFF', note: 'Hex 前缀支持（蓝色叠加）' },
  { id: 'rgba', label: 'rgba 橙红', value: 'rgba(255, 107, 53, 0.35)', note: 'rgba() 前缀支持（半透暖橙）' },
  { id: 'hsl', label: 'hsl 青绿', value: 'hsl(150, 70%, 50%)', note: 'hsl() 前缀支持' },
  { id: 'hsla', label: 'hsla 紫调', value: 'hsla(275, 80%, 60%, 0.35)', note: 'hsla() 前缀支持' },
  { id: 'named', label: '命名色 rebeccapurple', value: 'rebeccapurple', note: 'CSS 命名色经 processColor 转为 #rrggbb（紫色半透叠加）' },
  { id: 'invalid', label: '非法串（忽略）', value: 'not-a-color', note: '非法格式，警告并回退透明不崩溃' },
];

export default function GlassTintColorCase() {
  const spec = glassEffectCases['F-02-003'];
  const { state, run } = useCaseResult();
  const [selected, setSelected] = useState<TintPreset>(TINT_PRESETS[1]!);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function selectTint(item: TintPreset) {
    void run(() => {
      if (Platform.OS !== 'ios' && String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('expo-glass-effect 原生玻璃视图仅支持 iOS 与 HarmonyOS，Android / Web 为普通 View 回退。');
      }
      if (Platform.OS === 'ios' && item.id === 'invalid') {
        throw new CaseConditionError('iOS 原生 UIColor 转换器会拒绝非法色串（not-a-color）并抛错，已拦截跳过。');
      }
      assertCondition(getGlassEffectNativeModule() !== null, '未检测到 ExpoGlassEffect 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'GlassView 尚未完成有效非零尺寸布局。'
      );
      setSelected(item);
      return [
        `已设置 tintColor=${item.value ?? 'undefined'}（${item.note}）`,
        `GlassView onLayout：${Math.round(layout.width)}×${Math.round(layout.height)}`,
        '请目视核对玻璃叠加染色与非法色串容错效果。',
      ].join('\n');
    });
  }

  return (
    <>
      <GlassSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <GlassBackdropScene height={260}>
          <GlassView
            glassEffectStyle="regular"
            tintColor={selected.value}
            style={styles.glassCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={styles.eyebrow}>TINT COLOR</Text>
            <Text style={styles.cardTitle}>{selected.label}</Text>
            <Text style={styles.cardMeta}>{selected.value ?? 'undefined'}</Text>
          </GlassView>
        </GlassBackdropScene>

        <ActionRow>
          {TINT_PRESETS.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={selected.id === item.id ? 'primary' : 'secondary'}
              onPress={() => selectTint(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="tintColor" value={selected.value ?? 'undefined'} />
        <DataRow label="预期原生处理" value={selected.note} />
        <Note>
          CSS 命名色在 JS 侧通过 processColor 归一化；其余非法格式在 HarmonyOS 原生端输出 console.warn 并回退 Color.Transparent，避免渲染期抛错。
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
