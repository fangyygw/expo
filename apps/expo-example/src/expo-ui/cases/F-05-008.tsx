import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Divider 支持横向与纵向（vertical）两种方向、自定义 strokeWidth 线宽、color 颜色与 lineCap 端点样式。';

const CAPS: Array<'butt' | 'round' | 'square'> = ['butt', 'round', 'square'];

export default function ArkUIDividerCase() {
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [capIdx, setCapIdx] = useState(1);
  const [accent, setAccent] = useState('#0a59f7');
  const lineCap = CAPS[capIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Divider"
      title="Divider 分割线"
      steps={[
        '切换线宽（1 / 2 / 6）、端点样式（butt / round / square）和颜色。',
        '观察上方横向分割线与下方三栏之间的纵向 vertical 分割线同步变化。',
        '点击「记录并校验组件状态」完成验收。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Divider === 'function', 'ArkUI.Divider 未正确导出');
        return `Divider strokeWidth=${strokeWidth}vp · lineCap=${lineCap} · color=${accent}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`线宽: ${strokeWidth}vp`}
          onPress={() => setStrokeWidth((w) => (w === 1 ? 2 : w === 2 ? 6 : 1))}
        />
        <ActionButton
          label={`端点: ${lineCap}`}
          onPress={() => setCapIdx((i) => (i + 1) % CAPS.length)}
        />
        <ActionButton
          label={accent === '#0a59f7' ? '换橙色' : '换蓝色'}
          onPress={() => setAccent((c) => (c === '#0a59f7' ? '#ea580c' : '#0a59f7'))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={14}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Text fontSize={14}>上方内容区</ArkUI.Text>
          <ArkUI.Divider strokeWidth={strokeWidth} color={accent} lineCap={lineCap} />
          <ArkUI.Text fontSize={14}>横向分割线下方内容区</ArkUI.Text>
          <ArkUI.Divider strokeWidth={1} color="#cbd5e1" />
          <ArkUI.Row
            alignItems="center"
            justifyContent="spaceEvenly"
            modifiers={[ArkModifiers.width('100%'), ArkModifiers.height(36)]}>
            <ArkUI.Text fontSize={13}>左侧栏</ArkUI.Text>
            <ArkUI.Divider
              vertical
              strokeWidth={strokeWidth}
              color={accent}
              lineCap={lineCap}
              modifiers={[ArkModifiers.height(24)]}
            />
            <ArkUI.Text fontSize={13}>中间栏</ArkUI.Text>
            <ArkUI.Divider
              vertical
              strokeWidth={strokeWidth}
              color={accent}
              lineCap={lineCap}
              modifiers={[ArkModifiers.height(24)]}
            />
            <ArkUI.Text fontSize={13}>右侧栏</ArkUI.Text>
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前样式" value={`width=${strokeWidth}vp · cap=${lineCap} · color=${accent}`} />
    </ArkUiCaseShell>
  );
}
