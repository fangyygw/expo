import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Flex 支持 direction、wrap（wrap/noWrap/wrapReverse）、justifyContent 与 space(main/cross) 弹性流式换行布局。';

const TAGS = ['HarmonyOS', 'ArkUI', 'Expo SDK 57', 'Single Tree', 'Modifiers', 'Native UI', 'Flex Wrap'];
const JUSTIFY = ['start', 'center', 'spaceBetween', 'spaceEvenly'] as const;

export default function ArkUIFlexCase() {
  const [wrap, setWrap] = useState<'wrap' | 'noWrap' | 'wrapReverse'>('wrap');
  const [direction, setDirection] = useState<'row' | 'rowReverse'>('row');
  const [justifyIdx, setJustifyIdx] = useState(0);
  const [gap, setGap] = useState(8);

  const justify = JUSTIFY[justifyIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Flex"
      title="Flex 弹性流式容器（换行 / 方向 / 主交叉轴间距）"
      steps={[
        '点击「wrap: ...」按钮，观察标签在 wrap（自动换行）、wrapReverse（反向换行）、noWrap（单行压缩）间切换。',
        '切换主轴方向（row / rowReverse）、justifyContent 与 main/cross 间距，核对排布实时变化。',
        '点击「记录并校验组件状态」，核对 Flex 状态正常。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Flex === 'function', 'ArkUI.Flex 未正确导出');
        return `Flex direction=${direction} · wrap=${wrap} · justifyContent=${justify} · space=${gap}vp · tags=${TAGS.length}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`wrap: ${wrap}`}
          onPress={() =>
            setWrap((w) => (w === 'wrap' ? 'wrapReverse' : w === 'wrapReverse' ? 'noWrap' : 'wrap'))
          }
        />
        <ActionButton
          label={`direction: ${direction}`}
          onPress={() => setDirection((d) => (d === 'row' ? 'rowReverse' : 'row'))}
        />
        <ActionButton
          label={`justify: ${justify}`}
          onPress={() => setJustifyIdx((i) => (i + 1) % JUSTIFY.length)}
        />
        <ActionButton
          label={`间距: ${gap}vp`}
          onPress={() => setGap((g) => (g === 8 ? 14 : g === 14 ? 4 : 8))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={8}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Flex
            direction={direction}
            wrap={wrap}
            justifyContent={justify}
            alignItems="center"
            space={{ main: gap, cross: gap }}
            modifiers={[ArkModifiers.width('100%')]}>
            {TAGS.map((tag, idx) => (
              <ArkUI.Text
                key={tag}
                fontSize={13}
                fontWeight="medium"
                fontColor={idx % 2 === 0 ? '#0a59f7' : '#0f766e'}
                modifiers={[
                  ArkModifiers.padding({ horizontal: 12, vertical: 6 }),
                  ArkModifiers.backgroundColor(idx % 2 === 0 ? '#e8f1ff' : '#e6f7f5'),
                  ArkModifiers.borderRadius(16),
                ]}>
                {tag}
              </ArkUI.Text>
            ))}
          </ArkUI.Flex>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前布局" value={`${direction} / ${wrap} / ${justify} / space=${gap}`} />
    </ArkUiCaseShell>
  );
}
