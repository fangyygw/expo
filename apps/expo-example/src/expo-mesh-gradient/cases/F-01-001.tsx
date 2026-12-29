import * as MeshGradient from 'expo-mesh-gradient';
import { MeshGradientView } from 'expo-mesh-gradient';
import { useState } from 'react';
import { type LayoutChangeEvent, Platform, StyleSheet, Text } from 'react-native';
import { useCaseResult } from '../../registry';
import { ActionButton, DataRow, palette } from '../../ui';
import { MeshGradientCaseLayout } from '../MeshGradientCase';
import { meshGradientCases } from '../config';
import {
  assertCondition,
  assertMeshGradientSupported,
  getMeshGradientNativeModule,
  GRID_2X2_COLORS,
  GRID_2X2_POINTS,
} from '../helpers';

export default function MeshGradientExportAndBasicCase() {
  const spec = meshGradientCases['F-01-001'];
  const { state, run } = useCaseResult();
  const [layout, setLayout] = useState({ width: 0, height: 0 });

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setLayout(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  }

  function verify() {
    void run(() => {
      assertMeshGradientSupported();
      assertCondition(
        typeof MeshGradient.MeshGradientView === 'function',
        'JS 导出 MeshGradientView 不是函数。'
      );
      const nativeModule = getMeshGradientNativeModule();
      assertCondition(nativeModule !== null, '未检测到 ExpoMeshGradient 原生模块。');
      if (String(Platform.OS) === 'harmony') {
        const viewConfig = (globalThis as { expo?: { getViewConfig?: (name: string) => { validAttributes?: Record<string, unknown> } | null } })
          .expo?.getViewConfig?.('ExpoMeshGradient');
        const requiredProps = [
          'columns',
          'rows',
          'points',
          'colors',
          'smoothsColors',
          'resolution',
          'ignoresSafeArea',
          'mask',
        ] as const;
        for (const prop of requiredProps) {
          assertCondition(
            Boolean(viewConfig?.validAttributes?.[prop]),
            `ExpoMeshGradient 原生视图缺少已注册属性：${prop}。`
          );
        }
        assertCondition(
          layout.width > 0 && layout.height > 0,
          `MeshGradientView 尚未完成有效布局（${layout.width}×${layout.height}）。`
        );
        return `MeshGradientView 导出正常，ExpoMeshGradient 与 ${requiredProps.length} 项视图属性已注册，2×2 网格容器布局 ${Math.round(layout.width)}×${Math.round(layout.height)} dp。`;
      }
      assertCondition(
        layout.width > 0 && layout.height > 0,
        `MeshGradientView 尚未完成有效布局（${layout.width}×${layout.height}）。`
      );
      return `MeshGradientView 导出正常，ExpoMeshGradient 原生模块已注册，2×2 网格容器布局 ${Math.round(layout.width)}×${Math.round(layout.height)} dp。`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual>
      <MeshGradientView
        columns={2}
        rows={2}
        points={GRID_2X2_POINTS}
        colors={GRID_2X2_COLORS}
        onLayout={handleLayout}
        style={styles.preview}
      >
        <Text style={styles.badge}>2×2 MeshGradientView</Text>
      </MeshGradientView>
      <DataRow label="网格维度" value="2 × 2（4 顶点）" />
      <DataRow
        label="实测布局尺寸"
        value={layout.width > 0 ? `${Math.round(layout.width)} × ${Math.round(layout.height)} dp` : '等待 onLayout'}
      />
      <ActionButton label={spec.action} onPress={verify} disabled={state.phase === 'running'} />
    </MeshGradientCaseLayout>
  );
}

const styles = StyleSheet.create({
  preview: {
    borderRadius: 14,
    height: 180,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    padding: 14,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderRadius: 8,
    color: palette.text,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
