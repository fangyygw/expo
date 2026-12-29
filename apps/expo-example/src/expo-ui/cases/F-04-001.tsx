import MaskedView from '@expo/ui/community/masked-view';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

type MaskMode = 'text' | 'capsule';
const expected =
  'MaskedView 仅透出遮罩不透明区域的彩色条带，切换「文字遮罩 / 胶囊遮罩」后裁剪形状立即更新且容器尺寸大于 0。';

export default function CommunityMaskedViewCase() {
  const { state, run } = useCaseResult();
  const [mode, setMode] = useState<MaskMode>('text');
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  async function verify() {
    assertResult(typeof MaskedView === 'function', '@expo/ui/community/masked-view 未正确导出');
    assertResult(
      layout !== null && layout.width > 0 && layout.height > 0,
      'MaskedView 未完成布局测量（width / height 需大于 0）'
    );
    const next: MaskMode = mode === 'text' ? 'capsule' : 'text';
    setMode(next);
    return `MaskedView 已挂载（${layout.width.toFixed(1)} × ${layout.height.toFixed(1)}），已切换至「${next === 'text' ? '文字遮罩' : '胶囊遮罩'}」，请目检彩色条带裁剪效果`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'在真机或模拟器上运行示例应用（iOS / Android / HarmonyOS）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 观察下方彩色条带是否仅在「EXPO UI」粗体文字或胶囊形状内可见（其余区域应为透明/面板底色）。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「切换为胶囊遮罩 / 切换为文字遮罩」与「验证遮罩视图」，核对容器测量尺寸及视觉裁剪效果。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="MaskedView 透明通道遮罩">
        <View style={styles.frame}>
          <MaskedView
            style={styles.masked}
            onLayout={(e) =>
              setLayout({
                width: e.nativeEvent.layout.width,
                height: e.nativeEvent.layout.height,
              })
            }
            maskElement={
              <View style={styles.maskContainer}>
                {mode === 'text' ? (
                  <Text style={styles.maskText}>EXPO UI</Text>
                ) : (
                  <View style={styles.maskCapsule} />
                )}
              </View>
            }>
            <View style={styles.stripes}>
              <View style={[styles.stripe, { backgroundColor: '#2563EB' }]} />
              <View style={[styles.stripe, { backgroundColor: '#7C3AED' }]} />
              <View style={[styles.stripe, { backgroundColor: '#EC4899' }]} />
              <View style={[styles.stripe, { backgroundColor: '#F59E0B' }]} />
            </View>
          </MaskedView>
        </View>
        <DataRow label="当前遮罩" value={mode === 'text' ? '粗体文字遮罩' : '胶囊窗口遮罩'} />
        <DataRow
          label="布局尺寸"
          value={layout ? `${layout.width.toFixed(1)} × ${layout.height.toFixed(1)}` : '待测量'}
        />
        <ActionButton
          label={mode === 'text' ? '切换为胶囊遮罩' : '切换为文字遮罩'}
          tone="secondary"
          onPress={() => setMode((m) => (m === 'text' ? 'capsule' : 'text'))}
        />
        <ActionButton
          label="验证遮罩视图"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
  frame: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    borderRadius: 12,
    borderWidth: 1,
    height: 112,
    overflow: 'hidden',
    width: '100%',
  },
  masked: { flex: 1, height: '100%', width: '100%' },
  maskContainer: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    flex: 1,
    justifyContent: 'center',
  },
  maskText: { color: '#000000', fontSize: 44, fontWeight: '900', letterSpacing: 2 },
  maskCapsule: { backgroundColor: '#000000', borderRadius: 34, height: 64, width: 220 },
  stripes: { flex: 1, flexDirection: 'row' },
  stripe: { flex: 1, height: '100%' },
});
