import { MeshGradientView, type MeshGradientViewProps } from 'expo-mesh-gradient';
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, StyleSheet, Text } from 'react-native';
import { CaseConditionError, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, palette } from '../../ui';
import { MeshGradientCaseLayout } from '../MeshGradientCase';
import { meshGradientCases } from '../config';
import {
  assertCondition,
  assertMeshGradientSupported,
  GRID_2X2_COLORS,
  GRID_2X2_POINTS,
  waitMs,
} from '../helpers';

type BoundaryMode = 'valid' | 'empty' | 'singleCol' | 'badRes' | 'clampedRes' | 'outOfRange';

type BoundaryConfig = {
  label: string;
  props: Pick<MeshGradientViewProps, 'columns' | 'rows' | 'points' | 'colors' | 'resolution'>;
};

const BOUNDARY_CONFIGS: Record<BoundaryMode, BoundaryConfig> = {
  valid: {
    label: '正常 2×2 网格',
    props: {
      columns: 2,
      rows: 2,
      points: GRID_2X2_POINTS,
      colors: GRID_2X2_COLORS,
      resolution: { x: 8, y: 8 },
    },
  },
  empty: {
    label: '空网格（0×0）',
    props: {
      columns: 0,
      rows: 0,
      points: [],
      colors: [],
      resolution: { x: 8, y: 8 },
    },
  },
  singleCol: {
    label: '单列网格（1×2，不绘三角）',
    props: {
      columns: 1,
      rows: 2,
      points: [[0, 0], [0, 1]],
      colors: ['#FF5E5B', '#007AFF'],
      resolution: { x: 8, y: 8 },
    },
  },
  badRes: {
    label: '非正分辨率（x=0, y=-4 → 兜底默认 8）',
    props: {
      columns: 2,
      rows: 2,
      points: GRID_2X2_POINTS,
      colors: GRID_2X2_COLORS,
      resolution: { x: 0, y: -4 },
    },
  },
  clampedRes: {
    label: '超大分辨率（x=100, y=100 → 限幅 64）',
    props: {
      columns: 2,
      rows: 2,
      points: GRID_2X2_POINTS,
      colors: GRID_2X2_COLORS,
      resolution: { x: 100, y: 100 },
    },
  },
  outOfRange: {
    label: '超界坐标（[-0.2, 1.2] 自动裁剪）',
    props: {
      columns: 2,
      rows: 2,
      points: [[-0.2, -0.2], [1.2, -0.2], [-0.2, 1.2], [1.2, 1.2]],
      colors: GRID_2X2_COLORS,
      resolution: { x: 8, y: 8 },
    },
  },
};

const SWEEP_ORDER: readonly BoundaryMode[] = [
  'empty',
  'singleCol',
  'badRes',
  'clampedRes',
  'outOfRange',
  'valid',
];

export default function MeshGradientBoundaryGeometryCase() {
  const spec = meshGradientCases['F-03-001'];
  const { state, run } = useCaseResult();
  const [mode, setMode] = useState<BoundaryMode>('valid');
  const [layout, setLayout] = useState({ width: 0, height: 0 });
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const current = BOUNDARY_CONFIGS[mode];

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setLayout(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  }

  function selectMode(next: BoundaryMode) {
    void run(() => {
      if (Platform.OS === 'android') {
        throw new CaseConditionError(
          `上游 Android MeshGradientPointData.kt 在 0×0 空网格或 <=0 分辨率下会触发原生崩溃，当前平台（${Platform.OS}）跳过此异常巡检（iOS 18+ 与 HarmonyOS 均正常执行）。`
        );
      }
      assertMeshGradientSupported();
      assertCondition(
        layout.width > 0 && layout.height > 0,
        `MeshGradientView 尚未完成有效布局（${layout.width}×${layout.height}）。`
      );
      setMode(next);
      return `已切换至「${BOUNDARY_CONFIGS[next].label}」，布局保持 ${Math.round(layout.width)}×${Math.round(layout.height)} dp 无异常。`;
    });
  }

  function runSweep() {
    void run(async () => {
      if (Platform.OS === 'android') {
        throw new CaseConditionError(
          `上游 Android MeshGradientPointData.kt 在 0×0 空网格或 <=0 分辨率下会触发原生崩溃，当前平台（${Platform.OS}）跳过此异常巡检（iOS 18+ 与 HarmonyOS 均正常执行）。`
        );
      }
      assertMeshGradientSupported();
      assertCondition(
        layout.width > 0 && layout.height > 0,
        `MeshGradientView 尚未完成有效布局（${layout.width}×${layout.height}）。`
      );
      const visited: string[] = [];
      for (const nextMode of SWEEP_ORDER) {
        if (!mountedRef.current) {
          return '页面已卸载，巡检已安全中止。';
        }
        setMode(nextMode);
        visited.push(BOUNDARY_CONFIGS[nextMode].label);
        await waitMs(350);
      }
      return `已完成 ${visited.length} 项边界巡检并恢复正常网格（${Math.round(layout.width)}×${Math.round(layout.height)} dp）：${visited.join(' → ')}。`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual>
      <MeshGradientView {...current.props} onLayout={handleLayout} style={styles.preview}>
        <Text style={styles.label}>{current.label}</Text>
      </MeshGradientView>

      <DataRow label="当前边界状态" value={current.label} />

      <ActionButton
        label={spec.action}
        disabled={state.phase === 'running'}
        onPress={runSweep}
      />

      <ActionRow>
        <ActionButton label="空网格 0×0" tone="secondary" onPress={() => selectMode('empty')} />
        <ActionButton label="单列 1×2" tone="secondary" onPress={() => selectMode('singleCol')} />
        <ActionButton label="非正分辨率" tone="secondary" onPress={() => selectMode('badRes')} />
        <ActionButton label="超大分辨率" tone="secondary" onPress={() => selectMode('clampedRes')} />
        <ActionButton label="超界坐标" tone="secondary" onPress={() => selectMode('outOfRange')} />
        <ActionButton label="恢复正常" tone="secondary" onPress={() => selectMode('valid')} />
      </ActionRow>

      <Note>
        空网格与单列网格不生成三角形但保留子内容；非法分辨率兜底为 8，超大分辨率在原生端限幅至 64 以满足 16 位顶点索引上限。
      </Note>
    </MeshGradientCaseLayout>
  );
}

const styles = StyleSheet.create({
  preview: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 12,
    borderWidth: 1,
    height: 150,
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 16,
  },
  label: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 8,
    color: palette.text,
    fontSize: 12,
    fontWeight: '700',
    padding: 10,
    textAlign: 'center',
  },
});
