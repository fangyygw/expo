import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Stack 支持 9 方位 alignContent 层叠对齐、zIndex 动态改变上下层级，以及 offset 偏移叠放。';

const ALIGNMENTS = [
  'topStart',
  'top',
  'topEnd',
  'start',
  'center',
  'end',
  'bottomStart',
  'bottom',
  'bottomEnd',
] as const;

export default function ArkUIStackCase() {
  const [alignIdx, setAlignIdx] = useState(4);
  const [frontBlue, setFrontBlue] = useState(true);
  const alignContent = ALIGNMENTS[alignIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Stack"
      title="Stack 层叠布局容器"
      steps={[
        '点击「方位: ...」按钮切换 alignContent，观察绿色标签在底层卡片 9 个方位间移动。',
        '点击「将橙色层置顶 / 将蓝色层置顶」切换 zIndex，观察蓝色块与橙色块的遮挡层级互换。',
        '点击「记录并校验组件状态」核对层叠关系正确。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Stack === 'function', 'ArkUI.Stack 未正确导出');
        return `Stack alignContent=${alignContent} · 置顶层=${frontBlue ? '蓝色(z=2)' : '橙色(z=2)'}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`方位: ${alignContent}`}
          onPress={() => setAlignIdx((i) => (i + 1) % ALIGNMENTS.length)}
        />
        <ActionButton
          label={frontBlue ? '将橙色层置顶' : '将蓝色层置顶'}
          onPress={() => setFrontBlue((b) => !b)}
        />
      </ChipRow>

      <ArkUI.Host style={{ height: 170 }}>
        <ArkUI.Stack
          alignContent={alignContent}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.height('100%'),
            ArkModifiers.backgroundColor('#f1f5f9'),
            ArkModifiers.borderRadius(12),
            ArkModifiers.padding(12),
          ]}>
          <ArkUI.Column
            alignItems="center"
            justifyContent="center"
            modifiers={[
              ArkModifiers.align('center'),
              ArkModifiers.size({ width: 120, height: 70 }),
              ArkModifiers.backgroundColor('#2563eb'),
              ArkModifiers.borderRadius(10),
              ArkModifiers.offset({ x: -16, y: -12 }),
              ArkModifiers.zIndex(frontBlue ? 2 : 1),
            ]}>
            <ArkUI.Text fontColor="#ffffff" fontSize={12} fontWeight="bold">
              {`蓝层 z=${frontBlue ? 2 : 1}`}
            </ArkUI.Text>
          </ArkUI.Column>

          <ArkUI.Column
            alignItems="center"
            justifyContent="center"
            modifiers={[
              ArkModifiers.align('center'),
              ArkModifiers.size({ width: 120, height: 70 }),
              ArkModifiers.backgroundColor('#f97316'),
              ArkModifiers.borderRadius(10),
              ArkModifiers.offset({ x: 18, y: 14 }),
              ArkModifiers.zIndex(frontBlue ? 1 : 2),
            ]}>
            <ArkUI.Text fontColor="#ffffff" fontSize={12} fontWeight="bold">
              {`橙层 z=${frontBlue ? 1 : 2}`}
            </ArkUI.Text>
          </ArkUI.Column>

          <ArkUI.Text
            fontColor="#ffffff"
            fontSize={11}
            modifiers={[
              ArkModifiers.padding({ horizontal: 8, vertical: 4 }),
              ArkModifiers.backgroundColor('#059669'),
              ArkModifiers.borderRadius(6),
              ArkModifiers.zIndex(3),
            ]}>
            {alignContent}
          </ArkUI.Text>
        </ArkUI.Stack>
      </ArkUI.Host>

      <DataRow label="alignContent / 顶层" value={`${alignContent} / ${frontBlue ? '蓝层' : '橙层'}`} />
    </ArkUiCaseShell>
  );
}
