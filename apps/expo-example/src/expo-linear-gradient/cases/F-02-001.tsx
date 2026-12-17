import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, StyleSheet, Text, type ColorValue } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

type LocationPreset = {
  id: string;
  label: string;
  colors: readonly [ColorValue, ColorValue, ...ColorValue[]];
  locations: readonly [number, number, ...number[]] | null;
  summary: string;
};

const LOCATION_PRESETS: readonly LocationPreset[] = [
  {
    id: 'even',
    label: '均匀分布 (null)',
    colors: ['#FF453A', '#FFD60A', '#0A84FF'],
    locations: null,
    summary: 'locations=null（0 / 0.5 / 1 均匀分布）',
  },
  {
    id: 'partial',
    label: '偏移延伸 [0.2, 0.65, 0.85]',
    colors: ['#FF453A', '#FFD60A', '#0A84FF'],
    locations: [0.2, 0.65, 0.85],
    summary: '[0.2, 0.65, 0.85]（0~20% 纯红，85~100% 纯蓝）',
  },
  {
    id: 'hard50',
    label: '50% 硬过渡',
    colors: ['#111920', '#111920', '#72D8FF', '#7B61FF'],
    locations: [0, 0.5, 0.5, 1],
    summary: '[0, 0.5, 0.5, 1]（50% 处锐利跳变）',
  },
  {
    id: 'bands',
    label: '三段硬色带',
    colors: ['#FF3B30', '#FF3B30', '#FFCC00', '#FFCC00', '#34C759', '#34C759'],
    locations: [0, 0.33, 0.33, 0.66, 0.66, 1],
    summary: '[0, 0.33, 0.33, 0.66, 0.66, 1]（三等分纯色带）',
  },
];

export default function LinearGradientLocationsCase() {
  const spec = linearGradientCases['F-02-001'];
  const { state, run } = useCaseResult();
  const [preset, setPreset] = useState<LocationPreset>(LOCATION_PRESETS[2]!);

  function selectPreset(next: LocationPreset) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 线性渐变 locations 停靠点与硬过渡。');
      }
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      setPreset(next);
      return `已切换「${next.label}」：${next.summary}，请核对停靠位置与过渡锐度。`;
    });
  }

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={preset.colors}
          locations={preset.locations}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.preview}
        >
          <Text style={styles.previewLabel}>{preset.label}</Text>
          <Text style={styles.previewSub}>{preset.summary}</Text>
        </LinearGradient>

        <ActionRow>
          {LOCATION_PRESETS.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={preset.id === item.id ? 'primary' : 'secondary'}
              onPress={() => selectPreset(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="停靠点 locations" value={preset.locations ? JSON.stringify(preset.locations) : 'null'} />
        <DataRow label="颜色数" value={String(preset.colors.length)} />
        <Note>
          locations 需单调非递减且取值在 [0, 1]；重复同一停靠值可实现硬过渡，未覆盖 0/1 两端时首尾颜色自动向两端延伸。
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
    height: 132,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 18,
  },
  previewLabel: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  previewSub: {
    color: '#F9FAFB',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
