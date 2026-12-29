import { MeshGradientView } from 'expo-mesh-gradient';
import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { useCaseResult } from '../../registry';
import { ActionButton, DataRow, Note, palette } from '../../ui';
import { MeshGradientCaseLayout } from '../MeshGradientCase';
import { meshGradientCases } from '../config';
import {
  assertCondition,
  assertMeshGradientSupported,
  GRID_3X3_COLORS,
  GRID_3X3_CONTRAST_COLORS,
  GRID_3X3_SHIFTED_POINTS,
} from '../helpers';

export default function MeshGradientSmoothsColorsCase() {
  const spec = meshGradientCases['F-02-001'];
  const { state, run } = useCaseResult();
  const [highContrast, setHighContrast] = useState(false);
  const [leftSize, setLeftSize] = useState({ width: 0, height: 0 });
  const [rightSize, setRightSize] = useState({ width: 0, height: 0 });

  const colors = highContrast ? GRID_3X3_CONTRAST_COLORS : GRID_3X3_COLORS;

  function onSideLayout(side: 'left' | 'right', event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    const setter = side === 'left' ? setLeftSize : setRightSize;
    setter(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  }

  function togglePalette() {
    void run(() => {
      assertMeshGradientSupported();
      assertCondition(
        leftSize.width > 0 && leftSize.height > 0 && rightSize.width > 0 && rightSize.height > 0,
        `对照网格尚未完成布局（左 ${leftSize.width}×${leftSize.height}，右 ${rightSize.width}×${rightSize.height}）。`
      );
      const next = !highContrast;
      setHighContrast(next);
      return `已切换为${next ? '高对比暖冷配色' : '默认柔和多色'}对照（左 smoothsColors=true ${Math.round(leftSize.width)}×${Math.round(leftSize.height)} dp，右 smoothsColors=false ${Math.round(rightSize.width)}×${Math.round(rightSize.height)} dp）。`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual>
      <View style={styles.comparison}>
        <MeshGradientView
          columns={3}
          rows={3}
          points={GRID_3X3_SHIFTED_POINTS}
          colors={colors}
          smoothsColors
          onLayout={(event) => onSideLayout('left', event)}
          style={styles.sample}
        >
          <Text style={styles.label}>smoothsColors = true</Text>
        </MeshGradientView>
        <MeshGradientView
          columns={3}
          rows={3}
          points={GRID_3X3_SHIFTED_POINTS}
          colors={colors}
          smoothsColors={false}
          onLayout={(event) => onSideLayout('right', event)}
          style={styles.sample}
        >
          <Text style={styles.label}>smoothsColors = false</Text>
        </MeshGradientView>
      </View>

      <DataRow label="当前对照配色" value={highContrast ? '高对比暖冷配色' : '默认柔和多色'} />
      <Note>
        两侧顶点坐标完全一致：开启 smoothsColors 时颜色通道按 smoothstep 三次曲线插值，关闭时按线性步进插值，便于直接对比色彩过渡曲线差异。
      </Note>
      <ActionButton label={spec.action} onPress={togglePalette} />
    </MeshGradientCaseLayout>
  );
}

const styles = StyleSheet.create({
  comparison: {
    flexDirection: 'row',
    gap: 12,
  },
  sample: {
    borderRadius: 12,
    flex: 1,
    height: 180,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    padding: 8,
  },
  label: {
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 6,
    color: palette.text,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 6,
    textAlign: 'center',
  },
});
