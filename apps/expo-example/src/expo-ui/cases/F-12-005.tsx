import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Counter 原生步进器支持减号/加号点击触发 onDec / onInc、自定义中间文本展示，并在达到 0 或 10 边界时自动禁用对应按钮。';

export default function ArkUICounterCase() {
  const [count, setCount] = useState(3);
  const [incClicks, setIncClicks] = useState(0);
  const [decClicks, setDecClicks] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="Counter"
      title="Counter 原生步进计数器（边界禁用 / 回调）"
      steps={[
        '点击原生 Counter 的「-」与「+」按钮，观察中间数值与增减点击次数同步变化。',
        '减到 0 时确认「-」按钮自动置灰禁用；加到 10 时确认「+」按钮自动置灰禁用。',
        '点击「记录并校验组件状态」，核对数值范围与回调计数。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Counter === 'function', 'ArkUI.Counter 未正确导出');
        assertResult(count >= 0 && count <= 10, `count=${count} 超出边界 [0,10]`);
        return `Counter value=${count} (range 0..10) · onInc=${incClicks} · onDec=${decClicks}`;
      }}>
      <ChipRow>
        <ActionButton label="设为下界 0" onPress={() => setCount(0)} />
        <ActionButton label="设为 5" onPress={() => setCount(5)} />
        <ActionButton label="设为上界 10" onPress={() => setCount(10)} />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Row
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(16),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Column space={2} modifiers={[ArkModifiers.layoutWeight(1)]}>
            <ArkUI.Text fontSize={15} fontWeight="bold" fontColor="#182431">
              购买数量（0 ~ 10）
            </ArkUI.Text>
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              达到边界时自动设置 enableDec / enableInc = false
            </ArkUI.Text>
          </ArkUI.Column>
          <ArkUI.Counter
            enableDec={count > 0}
            enableInc={count < 10}
            onDec={() => {
              setCount((c) => Math.max(0, c - 1));
              setDecClicks((n) => n + 1);
            }}
            onInc={() => {
              setCount((c) => Math.min(10, c + 1));
              setIncClicks((n) => n + 1);
            }}>
            <ArkUI.Text fontSize={16} fontWeight="bold" fontColor="#0a59f7">
              {String(count)}
            </ArkUI.Text>
          </ArkUI.Counter>
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="当前值 / 边界态" value={`${count} (dec=${count > 0}, inc=${count < 10})`} />
      <DataRow label="onDec / onInc 次数" value={`${decClicks} / ${incClicks}`} />
    </ArkUiCaseShell>
  );
}
