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
  GRID_3X3_COLORS,
  GRID_3X3_POINTS,
  GRID_3X3_REVERSED_COLORS,
  GRID_3X3_SHIFTED_POINTS,
} from '../helpers';

const RESOLUTION_STEPS = [1, 8, 16] as const;

export default function MeshGradientDynamicUpdateCase() {
  const spec = meshGradientCases['F-01-002'];
  const { state, run } = useCaseResult();
  const [shifted, setShifted] = useState(false);
  const [reversed, setReversed] = useState(false);
  const [resolutionIndex, setResolutionIndex] = useState(1);
  const [childClicks, setChildClicks] = useState(0);
  const [showChildText, setShowChildText] = useState(true);
  const [layout, setLayout] = useState({ width: 0, height: 0 });

  const resolution = RESOLUTION_STEPS[resolutionIndex] ?? 8;
  const points = shifted ? GRID_3X3_SHIFTED_POINTS : GRID_3X3_POINTS;
  const colors = reversed ? GRID_3X3_REVERSED_COLORS : GRID_3X3_COLORS;

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setLayout(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  }

  function recordStatus(summary: string) {
    void run(() => {
      assertMeshGradientSupported();
      assertCondition(
        layout.width > 0 && layout.height > 0,
        `3×3 MeshGradientView 尚未完成有效布局（${layout.width}×${layout.height}）。`
      );
      assertCondition(
        points.length === 9 && colors.length === 9,
        `3×3 网格顶点/颜色数量异常：points=${points.length}, colors=${colors.length}。`
      );
      return `${summary}（布局 ${Math.round(layout.width)}×${Math.round(layout.height)} dp）`;
    });
  }

  return (
    <MeshGradientCaseLayout spec={spec} state={state} manual>
      <View style={styles.hero} onLayout={handleLayout}>
        <MeshGradientView
          columns={3}
          rows={3}
          points={points}
          colors={colors}
          resolution={{ x: resolution, y: resolution }}
          style={StyleSheet.absoluteFill}
        />
        <Text style={styles.heroTitle}>MESH GRADIENT 3×3</Text>
        {showChildText
          ? <Text style={styles.heroCopy}>移动顶点、反转配色并切换采样段数，子视图应保持清晰可点。</Text>
          : null}
        <ActionButton
          label={`子按钮点击次数：${childClicks}`}
          onPress={() => {
            const next = childClicks + 1;
            setChildClicks(next);
            recordStatus(`子视图按钮触发成功（累计 ${next} 次），当前中心点 ${shifted ? '(0.25, 0.7)' : '(0.5, 0.5)'}，采样 ${resolution}×${resolution}。`);
          }}
        />
      </View>

      <DataRow label="中心点坐标" value={shifted ? '(0.25, 0.7)' : '(0.5, 0.5)'} />
      <DataRow label="配色方向" value={reversed ? '已反转' : '默认顺序'} />
      <DataRow label="采样段数 resolution" value={`${resolution} × ${resolution}`} />
      <DataRow label="子视图交互计数" value={`${childClicks} 次 · 子文本${showChildText ? '显示' : '隐藏'}`} />

      <ActionRow>
        <ActionButton
          label="移动中心点"
          onPress={() => {
            const next = !shifted;
            setShifted(next);
            recordStatus(`中心点已切换为 ${next ? '(0.25, 0.7)' : '(0.5, 0.5)'}。`);
          }}
        />
        <ActionButton
          label="反转配色"
          tone="secondary"
          onPress={() => {
            const next = !reversed;
            setReversed(next);
            recordStatus(`配色已切换为${next ? '反转顺序' : '默认顺序'}。`);
          }}
        />
        <ActionButton
          label="切换采样"
          tone="secondary"
          onPress={() => {
            const nextIndex = (resolutionIndex + 1) % RESOLUTION_STEPS.length;
            const nextRes = RESOLUTION_STEPS[nextIndex] ?? 8;
            setResolutionIndex(nextIndex);
            recordStatus(`resolution 已更新为 ${nextRes} × ${nextRes}。`);
          }}
        />
        <ActionButton
          label={showChildText ? '移除子文本' : '添加子文本'}
          tone="secondary"
          onPress={() => {
            const next = !showChildText;
            setShowChildText(next);
            recordStatus(`渐变内子文本已${next ? '添加' : '移除'}。`);
          }}
        />
      </ActionRow>

      <ActionButton
        label={spec.action}
        tone="secondary"
        onPress={() => recordStatus(
          `3×3 网格动态状态：中心点=${shifted ? '(0.25,0.7)' : '(0.5,0.5)'}，配色=${reversed ? '反转' : '默认'}，resolution=${resolution}×${resolution}，子按钮点击=${childClicks} 次。`
        )}
      />
    </MeshGradientCaseLayout>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 14,
    gap: 10,
    height: 230,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    padding: 16,
  },
  heroTitle: {
    color: palette.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  heroCopy: {
    color: palette.text,
    fontSize: 12,
    lineHeight: 18,
  },
});
