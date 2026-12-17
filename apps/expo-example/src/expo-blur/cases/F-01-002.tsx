import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

export default function BlurBackdropContrastCase() {
  const spec = blurCases['F-01-002'];
  const { state, run } = useCaseResult();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [blurSize, setBlurSize] = useState<string>('待测量');

  function switchTheme(nextTheme: 'dark' | 'light') {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 毛玻璃模糊效果。');
      }
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      setTheme(nextTheme);
      return `已切换至${nextTheme === 'dark' ? '深色' : '浅色'}底景，BlurView 尺寸 ${blurSize}，请肉眼对比上下两张卡片。`;
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurBackdropScene theme={theme} height={310}>
          <BlurView
            intensity={50}
            tint="default"
            style={[styles.card, styles.blurCard]}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setBlurSize(`${Math.round(width)}×${Math.round(height)}`);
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
            intensity={0}
            tint="default"
            style={[styles.card, styles.clearCard]}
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
        <DataRow label="BlurView onLayout" value={blurSize} />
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
