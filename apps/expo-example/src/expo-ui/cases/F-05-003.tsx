import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Column 正确响应 space 间距、alignItems 水平对齐、justifyContent 垂直分布与 reverse 倒序排列。';

const ALIGNS: Array<'start' | 'center' | 'end'> = ['start', 'center', 'end'];
const JUSTIFIES: Array<'start' | 'center' | 'end' | 'spaceBetween' | 'spaceEvenly'> = [
  'start',
  'center',
  'end',
  'spaceBetween',
  'spaceEvenly',
];

export default function ArkUIColumnCase() {
  const [space, setSpace] = useState(8);
  const [alignIdx, setAlignIdx] = useState(0);
  const [justifyIdx, setJustifyIdx] = useState(0);
  const [reverse, setReverse] = useState(false);

  const alignItems = ALIGNS[alignIdx]!;
  const justifyContent = JUSTIFIES[justifyIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Column"
      title="Column 纵向布局容器"
      steps={[
        '依次点击「切换间距」「切换水平对齐」「切换主轴分布」「切换倒序」。',
        '观察预览框内 A / B / C 三个色块按对应属性实时重排。',
        '点击「记录并校验组件状态」，核对布局变化符合预期。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Column === 'function', 'ArkUI.Column 未正确导出');
        return `Column 配置：space=${space} · alignItems=${alignItems} · justifyContent=${justifyContent} · reverse=${String(reverse)}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`间距: ${space}`}
          onPress={() => setSpace((s) => (s === 4 ? 12 : s === 12 ? 20 : 4))}
        />
        <ActionButton
          label={`对齐: ${alignItems}`}
          onPress={() => setAlignIdx((i) => (i + 1) % ALIGNS.length)}
        />
        <ActionButton
          label={`分布: ${justifyContent}`}
          onPress={() => setJustifyIdx((i) => (i + 1) % JUSTIFIES.length)}
        />
        <ActionButton
          label={`倒序: ${reverse ? '开' : '关'}`}
          onPress={() => setReverse((r) => !r)}
        />
      </ChipRow>

      <ArkUI.Host style={{ height: 210 }}>
        <ArkUI.Column
          space={space}
          alignItems={alignItems}
          justifyContent={justifyContent}
          reverse={reverse}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.height('100%'),
            ArkModifiers.padding(12),
            ArkModifiers.backgroundColor('#f1f5f9'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Text
            fontColor="#ffffff"
            fontSize={13}
            modifiers={[
              ArkModifiers.padding({ horizontal: 14, vertical: 6 }),
              ArkModifiers.backgroundColor('#2563eb'),
              ArkModifiers.borderRadius(8),
            ]}>
            项 A（较短）
          </ArkUI.Text>
          <ArkUI.Text
            fontColor="#ffffff"
            fontSize={13}
            modifiers={[
              ArkModifiers.padding({ horizontal: 22, vertical: 6 }),
              ArkModifiers.backgroundColor('#059669'),
              ArkModifiers.borderRadius(8),
            ]}>
            项 B（中等宽度内容）
          </ArkUI.Text>
          <ArkUI.Text
            fontColor="#ffffff"
            fontSize={13}
            modifiers={[
              ArkModifiers.padding({ horizontal: 14, vertical: 6 }),
              ArkModifiers.backgroundColor('#d97706'),
              ArkModifiers.borderRadius(8),
            ]}>
            项 C
          </ArkUI.Text>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="space / reverse" value={`${space}vp / ${String(reverse)}`} />
      <DataRow label="alignItems / justifyContent" value={`${alignItems} / ${justifyContent}`} />
    </ArkUiCaseShell>
  );
}
