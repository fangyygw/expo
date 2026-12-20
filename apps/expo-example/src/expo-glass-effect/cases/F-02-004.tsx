import { GlassView, type GlassColorScheme } from 'expo-glass-effect';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GlassBackdropScene, GlassSpecPanel } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import { assertCondition, getGlassEffectNativeModule } from '../helpers';

const SCHEMES: readonly GlassColorScheme[] = ['light', 'auto', 'dark'];

const SCHEME_BIAS: Record<GlassColorScheme, string> = {
  light: 'brightness +0.1（提亮）',
  auto: 'brightness +0（默认基准）',
  dark: 'brightness -0.1（压暗）',
};

export default function GlassColorSchemeCase() {
  const spec = glassEffectCases['F-02-004'];
  const { state, run } = useCaseResult();
  const [scheme, setScheme] = useState<GlassColorScheme>('auto');
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function selectScheme(next: GlassColorScheme) {
    void run(() => {
      if (Platform.OS !== 'ios' && String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('expo-glass-effect 原生玻璃视图仅支持 iOS 与 HarmonyOS，Android / Web 为普通 View 回退。');
      }
      assertCondition(getGlassEffectNativeModule() !== null, '未检测到 ExpoGlassEffect 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'GlassView 尚未完成有效非零尺寸布局。'
      );
      setScheme(next);
      return [
        `已切换 colorScheme="${next}"（${SCHEME_BIAS[next]}）`,
        `主预览 GlassView onLayout：${Math.round(layout.width)}×${Math.round(layout.height)}`,
        '请目视对比主卡片与底部三联对照条的明暗差异。',
      ].join('\n');
    });
  }

  return (
    <>
      <GlassSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <GlassBackdropScene height={320}>
          <GlassView
            glassEffectStyle="regular"
            colorScheme={scheme}
            style={styles.mainCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={styles.eyebrow}>COLOR SCHEME · {scheme.toUpperCase()}</Text>
            <Text style={styles.cardTitle}>{SCHEME_BIAS[scheme]}</Text>
            <Text style={styles.cardMeta}>glassEffectStyle=regular</Text>
          </GlassView>

          <View style={styles.compareRow}>
            {SCHEMES.map(item => (
              <GlassView
                key={item}
                glassEffectStyle="regular"
                colorScheme={item}
                style={styles.compareChip}
              >
                <Text style={styles.chipText}>{item}</Text>
              </GlassView>
            ))}
          </View>
        </GlassBackdropScene>

        <ActionRow>
          {SCHEMES.map(item => (
            <ActionButton
              key={item}
              label={item}
              tone={scheme === item ? 'primary' : 'secondary'}
              onPress={() => selectScheme(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="colorScheme" value={scheme} />
        <DataRow label="HarmonyOS 近似策略" value={SCHEME_BIAS[scheme]} />
        <Note>
          ArkUI backgroundEffect 无独立 colorMode 字段，HarmonyOS 伴生实现通过 brightness 偏置（light +0.1 / auto 0
          / dark -0.1）模拟明暗方案差异。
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
  mainCard: {
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 16,
    borderWidth: 1,
    gap: 5,
    left: 16,
    overflow: 'hidden',
    padding: 16,
    position: 'absolute',
    right: 16,
    top: 86,
  },
  eyebrow: {
    color: '#FFCC00',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 11,
  },
  compareRow: {
    bottom: 16,
    flexDirection: 'row',
    gap: 8,
    left: 16,
    position: 'absolute',
    right: 16,
  },
  compareChip: {
    alignItems: 'center',
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingVertical: 14,
  },
  chipText: {
    color: '#FFFFFF',
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '800',
  },
});
