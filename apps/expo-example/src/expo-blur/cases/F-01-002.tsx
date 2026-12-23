import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel, useBlurBackdrop } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

export default function BlurBackdropContrastCase() {
  const spec = blurCases['F-01-002'];
  const { state, run } = useCaseResult();
  const { targetRef, blurProps } = useBlurBackdrop();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [blurLayout, setBlurLayout] = useState<{ width: number; height: number } | null>(null);
  const [clearLayout, setClearLayout] = useState<{ width: number; height: number } | null>(null);

  const blurSize = blurLayout ? `${Math.round(blurLayout.width)}×${Math.round(blurLayout.height)}` : '待测量';
  const clearSize = clearLayout ? `${Math.round(clearLayout.width)}×${Math.round(clearLayout.height)}` : '待测量';

  function switchTheme(nextTheme: 'dark' | 'light') {
    void run(() => {
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      assertCondition(
        blurLayout !== null && blurLayout.width > 0 && blurLayout.height > 0,
        '上方默认 BlurView 尚未完成有效非零尺寸布局。'
      );
      assertCondition(
        clearLayout !== null && clearLayout.width > 0 && clearLayout.height > 0,
        '下方无模糊对照 BlurView 尚未完成有效非零尺寸布局。'
      );
      setTheme(nextTheme);
      return [
        `[前置检查通过] 默认 BlurView 尺寸 ${blurSize}，无模糊对照层尺寸 ${clearSize}`,
        `已切换至${nextTheme === 'dark' ? '深色' : '浅色'}高对比底景，请目视确认上方卡片毛玻璃柔化、下方卡片保持清晰锐利。`,
      ].join('\n');
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurBackdropScene targetRef={targetRef} theme={theme} height={310}>
          <BlurView
            {...blurProps}
            intensity={50}
            tint="default"
            style={[styles.card, styles.blurCard]}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setBlurLayout({ width, height });
            }}
          >
            <Text style={[styles.eyebrow, theme === 'light' && styles.eyebrowLight]}>BLURVIEW · 默认</Text>
            <Text style={[styles.cardTitle, theme === 'light' && styles.cardTitleLight]}>
              tint=default · intensity=50
            </Text>
            <Text style={[styles.cardSub, theme === 'light' && styles.cardSubLight]}>
              后方色条、数字与彩球应呈现明显毛玻璃柔化
            </Text>
          </BlurView>

          <BlurView
            {...blurProps}
            intensity={0}
            tint="default"
            style={[styles.card, styles.clearCard]}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setClearLayout({ width, height });
            }}
          >
            <Text style={[styles.eyebrow, theme === 'light' && styles.eyebrowLight]}>对照层 · 无模糊</Text>
            <Text style={[styles.cardTitle, theme === 'light' && styles.cardTitleLight]}>
              intensity=0（BlurStyle.NONE）
            </Text>
            <Text style={[styles.cardSub, theme === 'light' && styles.cardSubLight]}>
              后方底景应保持清晰锐利，无任何模糊遮罩
            </Text>
          </BlurView>
        </BlurBackdropScene>

        <ActionRow>
          <ActionButton
            label="深色高对比底景"
            tone={theme === 'dark' ? 'primary' : 'secondary'}
            onPress={() => switchTheme('dark')}
          />
          <ActionButton
            label="浅色高对比底景"
            tone={theme === 'light' ? 'primary' : 'secondary'}
            onPress={() => switchTheme('light')}
          />
        </ActionRow>

        <DataRow label="当前底景" value={theme === 'dark' ? '深色 (#1E2A36)' : '浅色 (#EEF2F8)'} />
        <DataRow label="默认 BlurView onLayout" value={blurSize} />
        <DataRow label="无模糊对照 onLayout" value={clearSize} />
        <Note>上方卡片启用默认 50 强度模糊，下方卡片为 0 强度无模糊对照，用于在同屏背景上直观验证模糊效果。</Note>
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
  card: {
    borderColor: 'rgba(255,255,255,0.45)',
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
    left: 16,
    overflow: 'hidden',
    padding: 14,
    position: 'absolute',
    right: 16,
  },
  blurCard: {
    top: 76,
  },
  clearCard: {
    bottom: 16,
  },
  eyebrow: {
    color: '#FFCC00',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  eyebrowLight: {
    color: '#1D4ED8',
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  cardTitleLight: {
    color: '#111827',
  },
  cardSub: {
    color: '#F3F4F6',
    fontSize: 12,
  },
  cardSubLight: {
    color: '#374151',
  },
});
