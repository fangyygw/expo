import { MeshGradientView, type MeshGradientViewProps } from 'expo-mesh-gradient';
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
  waitMs,
} from '../helpers';

type DataBoundaryMode = 'valid' | 'fewPoints' | 'fewColors' | 'invalidColor';

type DataBoundaryConfig = {
  label: string;
  props: Pick<MeshGradientViewProps, 'columns' | 'rows' | 'points' | 'colors'>;
};

const DATA_CONFIGS: Record<DataBoundaryMode, DataBoundaryConfig> = {
  valid: {
    label: '正常 2×2 网格（4 点 4 色）',
    props: {
      columns: 2,
      rows: 2,
      points: GRID_2X2_POINTS,
      colors: GRID_2X2_COLORS,
    },
  },
  fewPoints: {
    label: '点数不足（2×2 仅 3 点）',
    props: {
      columns: 2,
      rows: 2,
      points: GRID_2X2_POINTS.slice(0, 3),
      colors: GRID_2X2_COLORS,
    },
  },
  fewColors: {
    label: '颜色不足（2×2 仅 2 色）',
    props: {
      columns: 2,
      rows: 2,
      points: GRID_2X2_POINTS,
      colors: GRID_2X2_COLORS.slice(0, 2),
    },
  },
  invalidColor: {
    label: '含非法颜色字符串（按透明黑兜底）',
    props: {
      columns: 2,
      rows: 2,
      points: GRID_2X2_POINTS,
      colors: ['not-a-valid-color', '#FFB000', '#7B61FF', '#007AFF'],
    },
  },
};

const RECOVERY_ORDER: readonly DataBoundaryMode[] = [
  'fewPoints',
  'fewColors',
  'invalidColor',
  'valid',
];

export default function MeshGradientMismatchAndRecoveryCase() {
  const spec = meshGradientCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [mode, setMode] = useState<DataBoundaryMode>('valid');

  const current = DATA_CONFIGS[mode];

  function selectMode(next: DataBoundaryMode) {
    setMode(next);
    void run(() => {
      assertHarmonyMeshGradient();
      return `已切换至「${DATA_CONFIGS[next].label}」，未触发崩溃，子内容保持可见。`;
    });
  }

  function runRecoverySweep() {
    void run(async () => {
      assertHarmonyMeshGradient();
      const steps: string[] = [];
      for (const nextMode of RECOVERY_ORDER) {
        setMode(nextMode);
        steps.push(DATA_CONFIGS[nextMode].label);
        await waitMs(400);
      }
      return `异常容错与恢复完成：${steps.join(' → ')}。`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual>
      <MeshGradientView {...current.props} style={styles.preview}>
        <Text style={styles.label}>{current.label}</Text>
      </MeshGradientView>

      <DataRow label="当前数据状态" value={current.label} />

      <ActionButton
        label={spec.action}
        disabled={state.phase === 'running'}
        onPress={runRecoverySweep}
      />

      <ActionRow>
        <ActionButton label="点数不足" tone="secondary" onPress={() => selectMode('fewPoints')} />
        <ActionButton label="颜色不足" tone="secondary" onPress={() => selectMode('fewColors')} />
        <ActionButton label="非法颜色" tone="secondary" onPress={() => selectMode('invalidColor')} />
        <ActionButton label="恢复 2×2" tone="secondary" onPress={() => selectMode('valid')} />
      </ActionRow>

      <Note>
        当点色数组长度不足或包含不可解析的颜色字符串时，HarmonyOS 实现通过边界检查与透明黑兜底避免越界崩溃；恢复合法参数后应重新绘制完整四角渐变。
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
