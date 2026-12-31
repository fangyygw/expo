import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'RNHostView 在原生 ArkUI Column 内正常嵌入 React Native 视图，支持触摸事件穿透点击与动态高度更新。';

export default function ArkUIRNHostViewCase() {
  const [rnTaps, setRnTaps] = useState(0);
  const [arkTaps, setArkTaps] = useState(0);
  const [expanded, setExpanded] = useState(false);

  return (
    <ArkUiCaseShell
      componentName="RNHostView"
      title="RNHostView（ArkUI 内嵌 React Native 视图）"
      steps={[
        '点击上方原生 ArkUI 按钮「ArkUI +1」，确认「ArkUI 按钮点击」递增。',
        '点击中间蓝色边框卡片内的 React Native 按钮「点我 +1（RN: ...）」及「展开多行 / 收起多行」，确认 RN 触摸事件与动态高度同步生效。',
        '点击「记录并校验组件状态」，核对混合渲染与事件响应正常。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.RNHostView === 'function', 'ArkUI.RNHostView 未正确导出');
        return `RNHostView 混合渲染就绪 · ArkUI点击=${arkTaps} · RN内嵌点击=${rnTaps} · 展开态=${String(expanded)}`;
      }}>
      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={10}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(12),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Row space={8} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text fontSize={14} fontWeight="medium">
              上方原生 ArkUI 区域
            </ArkUI.Text>
            <ArkUI.Blank />
            <ArkUI.Button
              label={`ArkUI +1 (${arkTaps})`}
              controlSize="small"
              onClick={() => setArkTaps((n) => n + 1)}
            />
          </ArkUI.Row>

          <ArkUI.RNHostView matchContents>
            <View style={styles.rnCard}>
              <Text style={styles.rnTitle}>React Native 嵌入卡片（ContentSlot）</Text>
              <Text style={styles.rnDesc}>
                {expanded
                  ? '已展开：这是通过 RNHostView 嵌入原生 ArkUI 树内的多行 React Native 文本，高度随布局自动重测并同步给 ArkUI。'
                  : '点击下方按钮验证 RNHostView 触摸转发与高度自适应。'}
              </Text>
              <View style={styles.rnBtnRow}>
                <Pressable style={styles.rnBtn} onPress={() => setRnTaps((n) => n + 1)}>
                  <Text style={styles.rnBtnText}>{`点我 +1（RN: ${rnTaps}）`}</Text>
                </Pressable>
                <Pressable
                  style={[styles.rnBtn, styles.rnBtnSecondary]}
                  onPress={() => setExpanded((e) => !e)}>
                  <Text style={styles.rnBtnSecondaryText}>{expanded ? '收起文本' : '展开多行'}</Text>
                </Pressable>
              </View>
            </View>
          </ArkUI.RNHostView>

          <ArkUI.Text fontSize={12} fontColor="#64748b">
            下方原生 ArkUI 注脚（紧随 RNHostView 高度排布）
          </ArkUI.Text>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="ArkUI / RN 点击次数" value={`${arkTaps} / ${rnTaps}`} />
      <DataRow label="RN 卡片展开状态" value={expanded ? '已展开' : '已收起'} />
    </ArkUiCaseShell>
  );
}

const styles = StyleSheet.create({
  rnCard: {
    width: '100%',
    backgroundColor: '#eff6ff',
    borderColor: '#3b82f6',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  rnTitle: { color: '#1d4ed8', fontSize: 14, fontWeight: '700' },
  rnDesc: { color: '#334155', fontSize: 12, lineHeight: 18 },
  rnBtnRow: { flexDirection: 'row', gap: 8 },
  rnBtn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  rnBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  rnBtnSecondary: { backgroundColor: '#dbeafe' },
  rnBtnSecondaryText: { color: '#1e40af', fontSize: 12, fontWeight: '600' },
});
