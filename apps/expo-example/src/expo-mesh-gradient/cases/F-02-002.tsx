import { MeshGradientView } from 'expo-mesh-gradient';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { MeshGradientCaseLayout } from '../MeshGradientCase';
import { meshGradientCases } from '../config';
import {
  GRID_2X2_COLORS,
  GRID_2X2_POINTS,
} from '../helpers';

export default function MeshGradientPlatformPropsCase() {
  const spec = meshGradientCases['F-02-002'];
  const { state, run } = useCaseResult();
  const [ignoresSafeArea, setIgnoresSafeArea] = useState(true);
  const [mask, setMask] = useState(false);
  const [childPressCount, setChildPressCount] = useState(0);

  function verifyPlatformAvailability(nextSafeArea: boolean, nextMask: boolean, nextClicks: number) {
    void run(() => {
      if (Platform.OS !== 'ios') {
        throw new CaseConditionError(
          `ignoresSafeArea 与 mask 为 iOS（SwiftUI）平台特有属性（@platform ios），当前平台（${String(Platform.OS)}）不适用。传入 ignoresSafeArea=${String(nextSafeArea)}、mask=${String(nextMask)} 会安全忽略不崩溃，子视图保持可见可点（当前点击 ${nextClicks} 次）。`
        );
      }
      if (parseInt(String(Platform.Version), 10) < 18) {
        throw new CaseConditionError(`iOS 网格渐变需要 iOS 18+，当前系统版本为 ${String(Platform.Version)}。`);
      }
      return `iOS 平台 ignoresSafeArea=${String(nextSafeArea)}，mask=${String(nextMask)}，子视图点击=${nextClicks} 次。`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual={Platform.OS === 'ios'}>
      <View style={styles.preview}>
        <MeshGradientView
          columns={2}
          rows={2}
          points={GRID_2X2_POINTS}
          colors={GRID_2X2_COLORS}
          ignoresSafeArea={ignoresSafeArea}
          mask={mask}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.caption}>
          {`ignoresSafeArea=${String(ignoresSafeArea)} · mask=${String(mask)}`}
        </Text>
        <ActionButton
          label={`子视图交互按钮（${childPressCount}）`}
          onPress={() => {
            setChildPressCount(prev => prev + 1);
          }}
        />
      </View>

      <DataRow label="ignoresSafeArea (@platform ios)" value={String(ignoresSafeArea)} />
      <DataRow label="mask (@platform ios)" value={String(mask)} />
      <DataRow label="子视图点击次数" value={childPressCount} />

      <ActionRow>
        <ActionButton
          label={`切换 ignoresSafeArea（当前 ${String(ignoresSafeArea)}）`}
          tone="secondary"
          onPress={() => {
            setIgnoresSafeArea(prev => !prev);
          }}
        />
        <ActionButton
          label={`切换 mask（当前 ${String(mask)}）`}
          tone="secondary"
          onPress={() => {
            setMask(prev => !prev);
          }}
        />
      </ActionRow>

      <ActionButton
        label={spec.action}
        onPress={() => verifyPlatformAvailability(ignoresSafeArea, mask, childPressCount)}
      />

      <Note>
        ignoresSafeArea 与 mask 为 iOS（SwiftUI）平台特有属性（@platform ios）：Android 与 HarmonyOS 均不支持 SwiftUI 安全区扩展及子视图 alpha 蒙版裁剪，传参会安全忽略不崩溃，本用例在非 iOS 平台上预期进入「条件不满足」。
      </Note>
    </MeshGradientCaseLayout>
  );
}

const styles = StyleSheet.create({
  preview: {
    borderRadius: 14,
    gap: 12,
    height: 190,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    padding: 16,
  },
  caption: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 6,
    color: palette.text,
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
