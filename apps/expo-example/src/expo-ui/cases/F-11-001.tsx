import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Badge 支持数字角标（含 maxCount=99 溢出显示 99+）、文字标签（如 NEW）、纯红点提示以及 rightTop/right/left 三种位置和自定义配色。';

const POSITIONS = ['rightTop', 'right', 'left'] as const;

export default function ArkUIBadgeCase() {
  const [count, setCount] = useState(5);
  const [posIdx, setPosIdx] = useState(0);
  const [showDot, setShowDot] = useState(true);

  const position = POSITIONS[posIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Badge"
      title="Badge 原生角标（数字 / 99+ / 文本 / 红点）"
      steps={[
        '点击「未读 +1」「未读 +100」「清零」观察第一个数字角标实时递增、超过 99 显示 99+、归零自动隐藏。',
        '点击「位置: ...」切换方位（rightTop / right / left），观察三个示例的角标方位变化。',
        '点击「隐藏红点 / 显示红点」验证纯红点 Badge 显示与隐藏。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Badge === 'function', 'ArkUI.Badge 未正确导出');
        return `Badge count=${count} · maxCount=99 · position=${position} · showDot=${String(showDot)}`;
      }}>
      <ChipRow>
        <ActionButton label="未读 +1" onPress={() => setCount((c) => c + 1)} />
        <ActionButton label="未读 +100" onPress={() => setCount((c) => c + 100)} />
        <ActionButton label="清零" onPress={() => setCount(0)} />
        <ActionButton
          label={`位置: ${position}`}
          onPress={() => setPosIdx((i) => (i + 1) % POSITIONS.length)}
        />
        <ActionButton
          label={showDot ? '隐藏红点' : '显示红点'}
          onPress={() => setShowDot((d) => !d)}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Row
          justifyContent="spaceEvenly"
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(20),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Badge
            count={count}
            maxCount={99}
            position={position}
            badgeColor="#ef4444"
            color="#ffffff"
            badgeSize={18}
            fontSize={11}>
            <ArkUI.Column
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.size({ width: 56, height: 56 }),
                ArkModifiers.backgroundColor('#e8f1ff'),
                ArkModifiers.borderRadius(14),
              ]}>
              <ArkUI.SymbolGlyph name="bell_fill" fontSize={24} fontColor="#0a59f7" />
            </ArkUI.Column>
          </ArkUI.Badge>

          <ArkUI.Badge
            value="NEW"
            position={position}
            badgeColor="#0a59f7"
            color="#ffffff"
            badgeSize={18}
            fontSize={10}>
            <ArkUI.Column
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.size({ width: 64, height: 56 }),
                ArkModifiers.backgroundColor('#f1f5f9'),
                ArkModifiers.borderRadius(14),
              ]}>
              <ArkUI.Text fontSize={13} fontWeight="bold" fontColor="#182431">
                活动
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.Badge>

          <ArkUI.Badge
            value={showDot ? '' : undefined}
            count={showDot ? undefined : 0}
            position={position}
            badgeColor="#22c55e"
            badgeSize={10}>
            <ArkUI.Column
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.size({ width: 56, height: 56 }),
                ArkModifiers.backgroundColor('#ecfdf5'),
                ArkModifiers.borderRadius(14),
              ]}>
              <ArkUI.SymbolGlyph name="envelope_fill" fontSize={22} fontColor="#059669" />
            </ArkUI.Column>
          </ArkUI.Badge>
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="未读数 / 位置" value={`${count} (max 99) / ${position}`} />
    </ArkUiCaseShell>
  );
}
