import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Row 正确响应 space、alignItems（top/center/bottom）、justifyContent、reverse，并支持子项 layoutWeight 按比例分配主轴宽度。';

const ALIGNS: Array<'top' | 'center' | 'bottom'> = ['top', 'center', 'bottom'];
const JUSTIFIES: Array<'start' | 'center' | 'end' | 'spaceBetween' | 'spaceAround'> = [
  'start',
  'center',
  'end',
  'spaceBetween',
  'spaceAround',
];

export default function ArkUIRowCase() {
  const [space, setSpace] = useState(8);
  const [alignIdx, setAlignIdx] = useState(1);
  const [justifyIdx, setJustifyIdx] = useState(0);
  const [reverse, setReverse] = useState(false);

  const alignItems = ALIGNS[alignIdx]!;
  const justifyContent = JUSTIFIES[justifyIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Row"
      title="Row 横向布局容器"
      steps={[
        '切换间距、交叉轴对齐（top/center/bottom）、主轴分布和倒序。',
        '观察上方固定高度 Row 中 3 个不同高度色块的排布，以及下方 1:2:1 layoutWeight 比例条。',
        '点击「记录并校验组件状态」确认无错位或溢出。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Row === 'function', 'ArkUI.Row 未正确导出');
        return `Row 配置：space=${space} · alignItems=${alignItems} · justifyContent=${justifyContent} · reverse=${String(reverse)}`;
      }}>
      <ChipRow>
        <ActionButton label={`间距: ${space}`} onPress={() => setSpace((s) => (s === 4 ? 14 : 4))} />
        <ActionButton
          label={`交叉轴: ${alignItems}`}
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

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column space={12} modifiers={[ArkModifiers.width('100%')]}>
          <ArkUI.Row
            space={space}
            alignItems={alignItems}
            justifyContent={justifyContent}
            reverse={reverse}
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.height(96),
              ArkModifiers.padding(10),
              ArkModifiers.backgroundColor('#f1f5f9'),
              ArkModifiers.borderRadius(12),
            ]}>
            <ArkUI.Text
              fontColor="#ffffff"
              fontSize={12}
              textAlign="center"
              modifiers={[
                ArkModifiers.width(56),
                ArkModifiers.height(32),
                ArkModifiers.backgroundColor('#2563eb'),
                ArkModifiers.borderRadius(6),
              ]}>
              1 (32)
            </ArkUI.Text>
            <ArkUI.Text
              fontColor="#ffffff"
              fontSize={12}
              textAlign="center"
              modifiers={[
                ArkModifiers.width(64),
                ArkModifiers.height(60),
                ArkModifiers.backgroundColor('#10b981'),
                ArkModifiers.borderRadius(6),
              ]}>
              2 (60)
            </ArkUI.Text>
            <ArkUI.Text
              fontColor="#ffffff"
              fontSize={12}
              textAlign="center"
              modifiers={[
                ArkModifiers.width(56),
                ArkModifiers.height(42),
                ArkModifiers.backgroundColor('#f59e0b'),
                ArkModifiers.borderRadius(6),
              ]}>
              3 (42)
            </ArkUI.Text>
          </ArkUI.Row>

          <ArkUI.Row space={6} modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text
              fontColor="#ffffff"
              fontSize={12}
              textAlign="center"
              modifiers={[
                ArkModifiers.layoutWeight(1),
                ArkModifiers.height(36),
                ArkModifiers.backgroundColor('#6366f1'),
                ArkModifiers.borderRadius(6),
              ]}>
              weight 1
            </ArkUI.Text>
            <ArkUI.Text
              fontColor="#ffffff"
              fontSize={12}
              textAlign="center"
              modifiers={[
                ArkModifiers.layoutWeight(2),
                ArkModifiers.height(36),
                ArkModifiers.backgroundColor('#ec4899'),
                ArkModifiers.borderRadius(6),
              ]}>
              weight 2
            </ArkUI.Text>
            <ArkUI.Text
              fontColor="#ffffff"
              fontSize={12}
              textAlign="center"
              modifiers={[
                ArkModifiers.layoutWeight(1),
                ArkModifiers.height(36),
                ArkModifiers.backgroundColor('#14b8a6'),
                ArkModifiers.borderRadius(6),
              ]}>
              weight 1
            </ArkUI.Text>
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前属性" value={`space=${space}, align=${alignItems}, justify=${justifyContent}, rev=${reverse}`} />
    </ArkUiCaseShell>
  );
}
