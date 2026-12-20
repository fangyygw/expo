import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

const DITHER_VALUES: ReadonlyArray<boolean | undefined> = [true, false, undefined];

export default function LinearGradientDitherPlatformCase() {
  const spec = linearGradientCases['F-03-004'];
  const { state, run } = useCaseResult();
  const [ditherIndex, setDitherIndex] = useState(0);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  const dither = DITHER_VALUES[ditherIndex];

  function checkDitherSupport() {
    void run(() => {
      if (String(Platform.OS) === 'harmony') {
        assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
        assertCondition(
          layout !== null && layout.width > 0 && layout.height > 0,
          '传入 dither 属性后 LinearGradient 未完成有效布局。'
        );
        throw new CaseConditionError(
          `dither 为 Android 平台特有属性（@platform android，用于控制 Android Paint.DITHER_FLAG），HarmonyOS 不适用。HarmonyOS 已安全忽略 dither=${String(dither)} 且视图渲染正常（${Math.round(layout.width)}×${Math.round(layout.height)}），无需额外配置。`
        );
      }

      if (Platform.OS !== 'android') {
        throw new CaseConditionError(
          `dither 为 Android 平台特有属性（@platform android），当前平台（${Platform.OS}）不适用。`
        );
      }

      return `Android 平台已应用 dither=${String(dither)}。`;
    });
  }

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={['#111827', '#1D4ED8', '#38BDF8']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          dither={dither}
          style={styles.gradientCard}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setLayout({ width, height });
          }}
        >
          <Text style={styles.cardLabel}>ANDROID-ONLY PROP</Text>
          <Text style={styles.cardTitle}>dither={String(dither)}</Text>
          <Text style={styles.cardDesc}>
            用于验证 Android 专属抖动属性在 HarmonyOS 上不报错且正确标识平台不适用
          </Text>
        </LinearGradient>

        <ActionRow>
          {DITHER_VALUES.map((val, idx) => (
            <ActionButton
              key={String(val)}
              label={`dither=${String(val)}`}
              tone={idx === ditherIndex ? 'primary' : 'secondary'}
              onPress={() => setDitherIndex(idx)}
            />
          ))}
        </ActionRow>

        <ActionRow>
          <ActionButton label={spec.action} onPress={checkDitherSupport} />
        </ActionRow>

        <DataRow label="平台标注" value="@platform android（HarmonyOS 不适用）" />
        <DataRow label="当前传入 dither" value={String(dither)} />
        <DataRow
          label="LinearGradient onLayout"
          value={layout ? `${Math.round(layout.width)}×${Math.round(layout.height)}` : '待测量'}
        />
        <Note>
          dither 在 Expo SDK 57 中仅适用于 Android；HarmonyOS 安全忽略该属性，点击「{spec.action}」后 Result 应进入「条件不满足」。
        </Note>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  gradientCard: {
    borderRadius: 16,
    gap: 6,
    overflow: 'hidden',
    padding: 18,
  },
  cardLabel: {
    color: '#FDE047',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cardDesc: {
    color: '#E5E7EB',
    fontSize: 12,
    lineHeight: 18,
  },
});
