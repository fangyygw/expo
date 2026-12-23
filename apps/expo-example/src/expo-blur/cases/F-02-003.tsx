import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel, useBlurBackdrop } from '../BlurCase';
import { blurCases } from '../config';
import { ALL_BLUR_TINTS, assertCondition, getBlurNativeModule, type BlurTintMeta } from '../helpers';

const TIERS: ReadonlyArray<BlurTintMeta['tier']> = ['极薄', '薄', '常规', '厚', '极厚'];

export default function BlurTintCoverageCase() {
  const spec = blurCases['F-02-003'];
  const { state, run } = useCaseResult();
  const { targetRef, blurProps } = useBlurBackdrop();
  const [selectedIndex, setSelectedIndex] = useState<number>(8);
  const [visited, setVisited] = useState<Set<string>>(() => new Set(['default']));
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  const current = ALL_BLUR_TINTS[selectedIndex] ?? ALL_BLUR_TINTS[0]!;

  function selectTint(index: number) {
    const target = ALL_BLUR_TINTS[index];
    if (!target) return;
    void run(() => {
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'BlurView 尚未完成有效非零尺寸布局。'
      );
      setSelectedIndex(index);
      const nextVisited = new Set(visited);
      nextVisited.add(target.tint);
      setVisited(nextVisited);
      return [
        `[前置检查通过] BlurView 尺寸 ${Math.round(layout.width)}×${Math.round(layout.height)}，已覆盖 ${nextVisited.size}/${ALL_BLUR_TINTS.length} 种`,
        `当前 tint="${target.tint}"（${target.tier} / ${target.arkStyle} / ${target.colorMode}），请目视核对材质厚度与明暗色调。`,
      ].join('\n');
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurBackdropScene targetRef={targetRef} height={260}>
          <BlurView
            {...blurProps}
            intensity={80}
            tint={current.tint}
            style={styles.blurCard}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setLayout({ width, height });
            }}
          >
            <Text style={[styles.cardLabel, current.colorMode === 'LIGHT' && styles.cardLabelLight]}>
              {current.tier}材质 · {current.colorMode}
            </Text>
            <Text style={[styles.cardTitle, current.colorMode === 'LIGHT' && styles.cardTitleLight]}>
              {current.tint}
            </Text>
            <Text style={[styles.cardMeta, current.colorMode === 'LIGHT' && styles.cardMetaLight]}>
              {current.arkStyle} · intensity=80
            </Text>
          </BlurView>
        </BlurBackdropScene>

        <ActionRow>
          <ActionButton
            label="下一个色调"
            onPress={() => selectTint((selectedIndex + 1) % ALL_BLUR_TINTS.length)}
          />
          <ActionButton
            label="上一个色调"
            tone="secondary"
            onPress={() => selectTint((selectedIndex - 1 + ALL_BLUR_TINTS.length) % ALL_BLUR_TINTS.length)}
          />
        </ActionRow>

        <DataRow label="当前 tint" value={current.tint} />
        <DataRow label="HarmonyOS 材质档位" value={`${current.tier}（${current.arkStyle}）`} />
        <DataRow label="ThemeColorMode" value={current.colorMode} />
        <DataRow label="已切换覆盖数" value={`${visited.size} / ${ALL_BLUR_TINTS.length}`} />

        {TIERS.map(tier => (
          <View key={tier} style={styles.tierGroup}>
            <Text style={styles.tierLabel}>{tier}材质</Text>
            <View style={styles.chipWrap}>
              {ALL_BLUR_TINTS.map((item, index) => {
                if (item.tier !== tier) return null;
                const active = index === selectedIndex;
                return (
                  <Pressable
                    key={item.tint}
                    onPress={() => selectTint(index)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item.tint}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        <Note>
          HarmonyOS 将 21 种 BlurTint 归并到 5 档系统材质与 LIGHT/DARK/SYSTEM 三态色彩模式；同档位 Light/Dark 变体仅改变明暗色调。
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
    borderColor: 'rgba(255,255,255,0.42)',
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
    letterSpacing: 0.8,
  },
  cardLabelLight: {
    color: '#1D4ED8',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cardTitleLight: {
    color: '#111827',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 11,
  },
  cardMetaLight: {
    color: '#374151',
  },
  tierGroup: {
    gap: 6,
    marginTop: 4,
  },
  tierLabel: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: '#007AFF',
  },
  chipText: {
    color: '#374151',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
});
