import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Blank 在 Row 与 Column 中自动撑满剩余主轴空间，支持 min 最小长度与 color 背景色可视化。';

export default function ArkUIBlankCase() {
  const [highlight, setHighlight] = useState(true);
  const [minWidth, setMinWidth] = useState(24);

  return (
    <ArkUiCaseShell
      componentName="Blank"
      title="Blank 弹性空白填充"
      steps={[
        '观察上方工具栏中「左侧标题」与「右侧操作」被 Blank 自动推至两端。',
        '切换「高亮 Blank 区域」查看 Blank 实际占据的浅蓝色弹性空间，并切换 min 最小长度。',
        '观察下方固定高度卡片中，Blank 将底部按钮自动压到底部。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Blank === 'function', 'ArkUI.Blank 未正确导出');
        return `Blank 渲染正常 · highlight=${String(highlight)} · min=${minWidth}vp`;
      }}>
      <ChipRow>
        <ActionButton
          label={highlight ? '隐藏 Blank 着色' : '高亮 Blank 区域'}
          onPress={() => setHighlight((v) => !v)}
        />
        <ActionButton
          label={`min: ${minWidth}vp`}
          onPress={() => setMinWidth((m) => (m === 24 ? 80 : 24))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column space={12} modifiers={[ArkModifiers.width('100%')]}>
          <ArkUI.Row
            alignItems="center"
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding(12),
              ArkModifiers.backgroundColor('#f8fafc'),
              ArkModifiers.borderRadius(10),
            ]}>
            <ArkUI.Text fontSize={15} fontWeight="bold">
              左侧标题
            </ArkUI.Text>
            <ArkUI.Blank
              min={minWidth}
              color={highlight ? '#bfdbfe' : 'transparent'}
              modifiers={[ArkModifiers.height(20)]}
            />
            <ArkUI.Button label="右侧按钮" controlSize="small" />
          </ArkUI.Row>

          <ArkUI.Column
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.height(130),
              ArkModifiers.padding(12),
              ArkModifiers.backgroundColor('#f8fafc'),
              ArkModifiers.borderRadius(10),
            ]}>
            <ArkUI.Text fontSize={14} fontWeight="medium">
              顶部说明文案（纵向 Column + Blank）
            </ArkUI.Text>
            <ArkUI.Blank
              min={16}
              color={highlight ? '#bbf7d0' : 'transparent'}
              modifiers={[ArkModifiers.width('100%')]}
            />
            <ArkUI.Text fontSize={13} fontColor="#0a59f7">
              底部贴底状态栏
            </ArkUI.Text>
          </ArkUI.Column>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="着色预览 / 最小尺寸" value={`${highlight ? '开启' : '透明'} / ${minWidth}vp`} />
    </ArkUiCaseShell>
  );
}
