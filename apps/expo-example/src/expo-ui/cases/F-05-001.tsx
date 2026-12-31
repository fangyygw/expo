import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Host 支持 light/dark 主题、ltr/rtl 布局方向、matchContents 自适应增高与缩高，以及 onLayoutContent 实时上报非零宽高。';

export default function ArkUIHostCase() {
  const [scheme, setScheme] = useState<'light' | 'dark'>('light');
  const [dir, setDir] = useState<'ltr' | 'rtl'>('ltr');
  const [extraRows, setExtraRows] = useState(1);
  const [layout, setLayout] = useState<{ width: number; height: number } | null>(null);

  return (
    <ArkUiCaseShell
      componentName="Host"
      title="Host 宿主容器（主题 / RTL / 自适应尺寸）"
      steps={[
        '点击「切至深色主题 / 切至浅色主题」与「切至 RTL / 切至 LTR」，观察 ArkUI 文本配色与行排布方向同步变化。',
        '点击「增加内容行」与「减少内容行」，观察 Host 容器随内容自动增高或缩高，同时 onLayoutContent 高度读数更新。',
        '点击「记录并校验组件状态」，核对 onLayoutContent 尺寸大于 0 且无裁切。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Host === 'function', 'ArkUI.Host 未正确导出');
        assertResult(
          layout !== null && layout.width > 0 && layout.height > 0,
          'Host 尚未收到有效的 onLayoutContent 尺寸回调'
        );
        return `Host 实测尺寸=${layout.width.toFixed(1)}×${layout.height.toFixed(1)}vp · colorScheme=${scheme} · layoutDirection=${dir} · 动态行数=${extraRows}`;
      }}>
      <ChipRow>
        <ActionButton
          label={scheme === 'light' ? '切至深色主题' : '切至浅色主题'}
          onPress={() => setScheme((s) => (s === 'light' ? 'dark' : 'light'))}
        />
        <ActionButton
          label={dir === 'ltr' ? '切至 RTL' : '切至 LTR'}
          onPress={() => setDir((d) => (d === 'ltr' ? 'rtl' : 'ltr'))}
        />
        <ActionButton
          label="增加内容行"
          onPress={() => setExtraRows((n) => Math.min(5, n + 1))}
        />
        <ActionButton
          label="减少内容行"
          onPress={() => setExtraRows((n) => Math.max(1, n - 1))}
        />
      </ChipRow>

      <View style={styles.previewBox}>
        <ArkUI.Host
          colorScheme={scheme}
          layoutDirection={dir}
          matchContents={{ vertical: true }}
          onLayoutContent={(e) => setLayout(e)}>
          <ArkUI.Column
            space={8}
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding(14),
              ArkModifiers.backgroundColor(scheme === 'dark' ? '#1c1c1e' : '#f3f6fb'),
              ArkModifiers.borderRadius(12),
            ]}>
            <ArkUI.Row space={8} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
              <ArkUI.SymbolGlyph name="house_fill" fontSize={20} fontColor="#0a59f7" />
              <ArkUI.Text fontSize={16} fontWeight="bold">
                {`ArkUI Host（${scheme.toUpperCase()} / ${dir.toUpperCase()}）`}
              </ArkUI.Text>
              <ArkUI.Blank />
              <ArkUI.Text fontSize={12} fontColor="#0a59f7">
                原生单树
              </ArkUI.Text>
            </ArkUI.Row>
            {Array.from({ length: extraRows }, (_, idx) => (
              <ArkUI.Text key={idx} fontSize={13}>
                {`动态行 #${idx + 1}：Host matchContents 随行数自动测量并同步高度。`}
              </ArkUI.Text>
            ))}
          </ArkUI.Column>
        </ArkUI.Host>
      </View>

      <DataRow label="当前主题 / 方向" value={`${scheme} / ${dir}`} />
      <DataRow
        label="onLayoutContent"
        value={layout ? `${layout.width.toFixed(1)} × ${layout.height.toFixed(1)} vp` : '待测量'}
      />
    </ArkUiCaseShell>
  );
}

const styles = StyleSheet.create({
  previewBox: { width: '100%' },
});
