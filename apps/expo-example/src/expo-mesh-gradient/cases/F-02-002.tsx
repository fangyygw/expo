import { MeshGradientView } from 'expo-mesh-gradient';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { MeshGradientCaseLayout } from '../MeshGradientCase';
import { meshGradientCases } from '../config';
import {
  assertHarmonyMeshGradient,
  GRID_2X2_COLORS,
  GRID_2X2_POINTS,
} from '../helpers';

export default function MeshGradientPlatformPropsCase() {
  const spec = meshGradientCases['F-02-002'];
  const { state, run } = useCaseResult();
  const [ignoresSafeArea, setIgnoresSafeArea] = useState(true);
  const [mask, setMask] = useState(false);
  const [childPressCount, setChildPressCount] = useState(0);

  function record(nextSafeArea: boolean, nextMask: boolean, nextClicks: number) {
    void run(() => {
      assertHarmonyMeshGradient();
      return `ignoresSafeArea=${String(nextSafeArea)}，mask=${String(nextMask)}，子视图点击=${nextClicks} 次（HarmonyOS 安全接收且不阻断子视图交互）。`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual>
      <MeshGradientView
        columns={2}
        rows={2}
        points={GRID_2X2_POINTS}
        colors={GRID_2X2_COLORS}
        ignoresSafeArea={ignoresSafeArea}
        mask={mask}
        style={styles.preview}
      >
        <Text style={styles.caption}>
          {`ignoresSafeArea=${String(ignoresSafeArea)} · mask=${String(mask)}`}
        </Text>
        <ActionButton
          label={`子视图交互按钮（${childPressCount}）`}
          onPress={() => {
            const nextClicks = childPressCount + 1;
            setChildPressCount(nextClicks);
            record(ignoresSafeArea, mask, nextClicks);
          }}
        />
      </MeshGradientView>

      <DataRow label="ignoresSafeArea" value={String(ignoresSafeArea)} />
      <DataRow label="mask" value={String(mask)} />
      <DataRow label="子视图点击次数" value={childPressCount} />

      <ActionRow>
        <ActionButton
          label={`切换 ignoresSafeArea（当前 ${String(ignoresSafeArea)}）`}
          onPress={() => {
            const next = !ignoresSafeArea;
            setIgnoresSafeArea(next);
            record(next, mask, childPressCount);
          }}
        />
        <ActionButton
          label={`切换 mask（当前 ${String(mask)}）`}
          tone="secondary"
          onPress={() => {
            const next = !mask;
            setMask(next);
            record(ignoresSafeArea, next, childPressCount);
          }}
        />
      </ActionRow>

      <ActionButton
        label={spec.action}
        tone="secondary"
        onPress={() => record(ignoresSafeArea, mask, childPressCount)}
      />

      <Note>
        ignoresSafeArea 与 mask 为 iOS 专属属性：HarmonyOS 与 Android 保持一致，安全接受该属性而不抛错；视图仍按 React Native 布局范围绘制，子视图保持可见并响应点击。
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
