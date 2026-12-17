import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { BlurBackdropScene, BlurSpecPanel } from '../BlurCase';
import { blurCases } from '../config';
import { assertCondition, getBlurNativeModule } from '../helpers';

const INTENSITY_PRESETS = [0, 25, 50, 75, 100] as const;

export default function BlurIntensityScaleCase() {
  const spec = blurCases['F-02-001'];
  const { state, run } = useCaseResult();
  const [intensity, setIntensity] = useState<number>(50);

  function updateIntensity(nextValue: number) {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 毛玻璃强度变化。');
      }
      assertCondition(getBlurNativeModule() !== null, '未检测到 ExpoBlur 原生模块。');
      setIntensity(nextValue);
      const hint = nextValue === 0 ? '（BlurStyle.NONE 无模糊）' : `（scale=${(nextValue / 100).toFixed(2)}）`;
      return `已动态更新 intensity=${nextValue} ${hint}，请核对卡片后方彩球与文字的模糊程度。`;
    });
  }

  return (
    <>
      <BlurSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <BlurBackdropScene height={260}>
          <BlurView
            intensity={intensity}
            tint="default"
            style={styles.blurCard}
          >
            <Text style={styles.cardLabel}>INTENSITY SCALE</Text>
            <Text style={styles.cardTitle}>当前强度：{intensity}</Text>
            <Text style={styles.cardMeta}>
              scale={(intensity / 100).toFixed(2)} · {intensity === 0 ? 'BlurStyle.NONE' : 'COMPONENT_REGULAR'}
            </Text>
          </BlurView>
        </BlurBackdropScene>

        <ActionRow>
          {INTENSITY_PRESETS.map(preset => (
            <ActionButton
              key={preset}
              label={`${preset}`}
              tone={intensity === preset ? 'primary' : 'secondary'}
              onPress={() => updateIntensity(preset)}
            />
          ))}
        </ActionRow>

        <ActionRow>
          <ActionButton
            label="强度 -10"
            tone="secondary"
            onPress={() => updateIntensity(Math.max(0, intensity - 10))}
          />
          <ActionButton
            label="强度 +10"
            tone="secondary"
            onPress={() => updateIntensity(Math.min(100, intensity + 10))}
          />
        </ActionRow>

        <DataRow label="intensity" value={String(intensity)} />
        <DataRow label="ArkUI scale" value={(intensity / 100).toFixed(2)} />
        <Note>intensity=0 时原生切换为 BlurStyle.NONE 关闭模糊；1~100 按 intensity/100 映射为系统材质缩放比例。</Note>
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
  cardLabel: {
    color: '#FFCC00',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  cardMeta: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 12,
  },
});
