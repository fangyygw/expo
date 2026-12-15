import { GlassView, type GlassStyle } from 'expo-glass-effect';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GlassBackdropScene, GlassSpecPanel } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import { assertCondition, getGlassEffectNativeModule } from '../helpers';

const STYLE_META: Record<GlassStyle, { label: string; preset: string }> = {
  regular: { label: 'regular（常规）', preset: 'radius=40, sat=1.5, bright=1.0' },
  clear: { label: 'clear（轻薄）', preset: 'radius=16, sat=1.2, bright=1.05' },
  none: { label: 'none（关闭）', preset: 'radius=0, sat=1.0, bright=1.0' },
};

const STYLES: readonly GlassStyle[] = ['regular', 'clear', 'none'];

export default function GlassStylePresetsCase() {
  const spec = glassEffectCases['F-02-001'];
  const { state, run } = useCaseResult();
  const [glassStyle, setGlassStyle] = useState<GlassStyle>('regular');

  function selectStyle(next: GlassStyle) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS GlassView 样式档位。');
      }
      assertCondition(getGlassEffectNativeModule() !== null, '未检测到 ExpoGlassEffect 原生模块。');
      setGlassStyle(next);
      return `已切换 glassEffectStyle="${next}"（${STYLE_META[next].preset}），请核对主预览卡与底部三联对照卡差异。`;
    });
  }

  return (
    <>
      <GlassSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <GlassBackdropScene height={320}>
          <GlassView glassEffectStyle={glassStyle} style={styles.mainCard}>
            <Text style={styles.eyebrow}>主预览 · {glassStyle.toUpperCase()}</Text>
            <Text style={styles.cardTitle}>{STYLE_META[glassStyle].label}</Text>
            <Text style={styles.cardMeta}>{STYLE_META[glassStyle].preset}</Text>
          </GlassView>

          <View style={styles.compareRow}>
            {STYLES.map(item => (
              <GlassView key={item} glassEffectStyle={item} style={styles.compareChip}>
                <Text style={styles.chipText}>{item}</Text>
              </GlassView>
            ))}
          </View>
        </GlassBackdropScene>

        <ActionRow>
          {STYLES.map(item => (
            <ActionButton
              key={item}
              label={STYLE_META[item].label}
              tone={glassStyle === item ? 'primary' : 'secondary'}
              onPress={() => selectStyle(item)}
            />
          ))}
        </ActionRow>

        <DataRow label="glassEffectStyle" value={glassStyle} />
        <DataRow label="ArkUI backgroundEffect" value={STYLE_META[glassStyle].preset} />
        <Note>底部三联卡同步渲染 regular / clear / none 以便横向对照模糊半径与饱和度差异。</Note>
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
    borderColor: 'rgba(255,255,255,0.38)',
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
    fontSize: 18,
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
