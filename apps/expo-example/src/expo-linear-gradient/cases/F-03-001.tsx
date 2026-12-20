import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, type ViewStyle } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GradientSpecPanel } from '../LinearGradientCase';
import { linearGradientCases } from '../config';
import { assertCondition, getLinearGradientNativeModule } from '../helpers';

type RadiusPreset = {
  id: string;
  label: string;
  style: ViewStyle;
  summary: string;
};

const RADIUS_PRESETS: readonly RadiusPreset[] = [
  { id: 'none', label: '直角 0', style: { borderRadius: 0 }, summary: 'borderRadius: 0' },
  { id: 'uniform', label: '统一圆角 20', style: { borderRadius: 20 }, summary: 'borderRadius: 20' },
  {
    id: 'asym',
    label: '分角圆角',
    style: {
      borderTopLeftRadius: 34,
      borderBottomRightRadius: 34,
      borderTopRightRadius: 6,
      borderBottomLeftRadius: 6,
    },
    summary: 'TL=34, TR=6, BR=34, BL=6',
  },
  { id: 'pill', label: '胶囊圆角', style: { borderRadius: 999 }, summary: 'borderRadius: 999' },
];

export default function LinearGradientRadiusAndResizeCase() {
  const spec = linearGradientCases['F-03-001'];
  const { state, run } = useCaseResult();
  const [radiusPreset, setRadiusPreset] = useState<RadiusPreset>(RADIUS_PRESETS[2]!);
  const [tall, setTall] = useState<boolean>(false);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  function updateShape(nextRadius: RadiusPreset, nextTall: boolean) {
    void run(() => {
      assertCondition(getLinearGradientNativeModule() !== null, '未检测到 ExpoLinearGradient 原生模块。');
      assertCondition(
        layout !== null && layout.width > 0 && layout.height > 0,
        'LinearGradient 尚未完成有效非零尺寸布局。'
      );
      setRadiusPreset(nextRadius);
      setTall(nextTall);
      return [
        `前置断言通过：原生模块就绪，当前已测尺寸 ${Math.round(layout.width)}×${Math.round(layout.height)}`,
        `已更新圆角「${nextRadius.label}」（${nextRadius.summary}），目标高度 ${nextTall ? '168dp' : '84dp'}`,
        '目视核对要点：未设 overflow: hidden 时渐变四角仍严格贴合圆角无溢出，高度变化后对角渐变完整铺满新区域。',
      ].join('\n');
    });
  }

  return (
    <>
      <GradientSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <LinearGradient
          colors={['#FF6B35', '#7B61FF', '#32ADE6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.preview,
            radiusPreset.style,
            { height: tall ? 168 : 84 },
          ]}
          onLayout={(event) => {
            const { width, height } = event.nativeEvent.layout;
            setLayout({ width, height });
          }}
        >
          <Text style={styles.cardTitle}>{radiusPreset.label}</Text>
          <Text style={styles.cardSub}>
            {radiusPreset.summary} · {tall ? '168dp' : '84dp'}
          </Text>
        </LinearGradient>

        <ActionRow>
          {RADIUS_PRESETS.map(item => (
            <ActionButton
              key={item.id}
              label={item.label}
              tone={radiusPreset.id === item.id ? 'primary' : 'secondary'}
              onPress={() => updateShape(item, tall)}
            />
          ))}
        </ActionRow>

        <ActionRow>
          <ActionButton
            label={tall ? '切换为紧凑高度 (84dp)' : '切换为展开高度 (168dp)'}
            tone="secondary"
            onPress={() => updateShape(radiusPreset, !tall)}
          />
        </ActionRow>

        <DataRow label="圆角配置" value={radiusPreset.summary} />
        <DataRow
          label="LinearGradient onLayout"
          value={layout ? `${Math.round(layout.width)}×${Math.round(layout.height)}` : '待测量'}
        />
        <Note>
          HarmonyOS 伴生层提取 style 中的 borderRadius 与四个独立角半径传给原生 ArkUI 渐变视图的 .borderRadius().clip(true)，并在 onAreaChange 时同步重算角度与色标。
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
    alignItems: 'center',
    gap: 4,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cardSub: {
    color: '#F3F4F6',
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '600',
  },
});
