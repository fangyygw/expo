import { MeshGradientView } from 'expo-mesh-gradient';
import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, palette } from '../../ui';
import { MeshGradientCaseLayout } from '../MeshGradientCase';
import { meshGradientCases } from '../config';
import {
  assertCondition,
  assertMeshGradientSupported,
  GRID_2X3_OPAQUE_COLORS,
  GRID_2X3_POINTS,
  GRID_2X3_TRANSPARENT_COLORS,
} from '../helpers';

export default function MeshGradientAlphaAndLifecycleCase() {
  const spec = meshGradientCases['F-01-003'];
  const { state, run } = useCaseResult();
  const [transparent, setTransparent] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [layout, setLayout] = useState({ width: 0, height: 0 });

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setLayout(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  }

  function record(nextTransparent: boolean, nextExpanded: boolean, nextMounted: boolean) {
    void run(() => {
      assertMeshGradientSupported();
      assertCondition(
        layout.width > 0 && layout.height > 0,
        `容器尚未完成有效布局（${layout.width}×${layout.height}）。`
      );
      return `2×3 矩形网格：${nextTransparent ? '40% 半透明' : '100% 不透明'} · 目标高度 ${nextExpanded ? 250 : 150} dp（当前布局 ${Math.round(layout.width)}×${Math.round(layout.height)} dp）· ${nextMounted ? '已挂载' : '已卸载'}。`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual>
      <View onLayout={handleLayout} style={[styles.scene, { height: expanded ? 250 : 150 }]}>
        <View style={styles.darkHalf} />
        <Text style={styles.backdrop}>透明底图</Text>
        {mounted
          ? (
              <MeshGradientView
                columns={2}
                rows={3}
                points={GRID_2X3_POINTS}
                colors={transparent ? GRID_2X3_TRANSPARENT_COLORS : GRID_2X3_OPAQUE_COLORS}
                style={StyleSheet.absoluteFill}
              />
            )
          : null}
      </View>

      <DataRow label="不透明度" value={transparent ? '40%（#RRGGBB66）' : '100% 不透明'} />
      <DataRow label="容器尺寸与状态" value={`高 ${expanded ? 250 : 150} dp · ${mounted ? '已挂载' : '已卸载'}`} />

      <ActionRow>
        <ActionButton
          label={transparent ? '切为不透明' : '切为半透明'}
          onPress={() => {
            const next = !transparent;
            setTransparent(next);
            record(next, expanded, mounted);
          }}
        />
        <ActionButton
          label={expanded ? '恢复 150 高' : '切换 250 高'}
          tone="secondary"
          onPress={() => {
            const next = !expanded;
            setExpanded(next);
            record(transparent, next, mounted);
          }}
        />
        <ActionButton
          label={mounted ? '卸载渐变' : '重新挂载'}
          tone="secondary"
          onPress={() => {
            const next = !mounted;
            setMounted(next);
            record(transparent, expanded, next);
          }}
        />
      </ActionRow>
    </MeshGradientCaseLayout>
  );
}

const styles = StyleSheet.create({
  scene: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  darkHalf: {
    backgroundColor: '#334155',
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: '50%',
  },
  backdrop: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    color: palette.text,
    fontSize: 20,
    fontWeight: '800',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
});
