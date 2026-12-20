import { GlassContainer, GlassView } from 'expo-glass-effect';
import { useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { GlassBackdropScene, GlassSpecPanel } from '../GlassEffectCase';
import { glassEffectCases } from '../config';
import { assertCondition, getGlassEffectNativeModule } from '../helpers';

const SPACINGS: ReadonlyArray<number | undefined> = [undefined, 0, 16, 48, -10];

export default function GlassContainerSpacingCase() {
  const spec = glassEffectCases['F-03-001'];
  const { state, run } = useCaseResult();
  const [spacingIndex, setSpacingIndex] = useState(0);
  const [containerLayout, setContainerLayout] = useState<{ width: number; height: number } | null>(null);
  const [childLayout, setChildLayout] = useState<{ width: number; height: number } | null>(null);

  const spacing = SPACINGS[spacingIndex];

  function verifyContainer(targetIndex?: number) {
    void run(() => {
      if (Platform.OS !== 'ios' && String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('expo-glass-effect 原生玻璃视图仅支持 iOS 与 HarmonyOS，Android / Web 为普通 View 回退。');
      }
      assertCondition(getGlassEffectNativeModule() !== null, '未检测到 ExpoGlassEffect 原生模块。');
      assertCondition(
        containerLayout !== null && containerLayout.width > 0 && containerLayout.height > 0,
        'GlassContainer 尚未完成有效非零尺寸布局。'
      );
      assertCondition(
        childLayout !== null && childLayout.width > 0 && childLayout.height > 0,
        '容器内子 GlassView 尚未完成有效非零尺寸布局。'
      );

      const nextIndex = targetIndex ?? (spacingIndex + 1) % SPACINGS.length;
      const nextSpacing = SPACINGS[nextIndex];
      setSpacingIndex(nextIndex);

      return [
        `GlassContainer 布局正常（${Math.round(containerLayout.width)}×${Math.round(containerLayout.height)}）`,
        `子 GlassView 布局正常（${Math.round(childLayout.width)}×${Math.round(childLayout.height)}）`,
        `已安全切换 spacing=${nextSpacing === undefined ? 'undefined' : String(nextSpacing)}（无异常）`,
      ].join('\n');
    });
  }

  return (
    <>
      <GlassSpecPanel spec={spec} />
      <Panel eyebrow="交互测试" title={spec.title}>
        <GlassBackdropScene height={210}>
          <GlassContainer
            spacing={spacing}
            style={styles.container}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setContainerLayout({ width, height });
            }}
          >
            <GlassView
              glassEffectStyle="regular"
              style={styles.chip}
              onLayout={(event) => {
                const { width, height } = event.nativeEvent.layout;
                setChildLayout({ width, height });
              }}
            >
              <Text style={styles.chipText}>REGULAR</Text>
            </GlassView>
            <GlassView glassEffectStyle="clear" tintColor="#66CCFF" style={styles.chip}>
              <Text style={styles.chipText}>CLEAR + TINT</Text>
            </GlassView>
          </GlassContainer>
        </GlassBackdropScene>

        <ActionRow>
          <ActionButton label={spec.action} onPress={() => verifyContainer()} />
        </ActionRow>

        <ActionRow>
          {SPACINGS.map((item, idx) => (
            <ActionButton
              key={item === undefined ? 'undef' : String(item)}
              label={item === undefined ? 'undefined' : String(item)}
              tone={idx === spacingIndex ? 'primary' : 'secondary'}
              onPress={() => verifyContainer(idx)}
            />
          ))}
        </ActionRow>

        <DataRow label="spacing" value={spacing === undefined ? 'undefined（默认）' : String(spacing)} />
        <DataRow
          label="GlassContainer onLayout"
          value={containerLayout ? `${Math.round(containerLayout.width)}×${Math.round(containerLayout.height)}` : '待测量'}
        />
        <Note>
          ArkUI 无跨节点液态融合 API，GlassContainer 在 HarmonyOS 上作为安全容器壳运行，接收 spacing 不抛错并正常承载子 GlassView 布局。
        </Note>
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult state={state} expected={spec.expected} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    bottom: 18,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    left: 16,
    padding: 12,
    position: 'absolute',
    right: 16,
  },
  chip: {
    alignItems: 'center',
    borderColor: 'rgba(255,255,255,0.42)',
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  chipText: {
    color: '#FFFFFF',
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '800',
  },
});
