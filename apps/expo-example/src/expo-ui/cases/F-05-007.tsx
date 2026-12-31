import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Blank 在铺满宽度的 Row/Column 中自动撑满剩余主轴空间；在自适应宽度的对照 Row 中，切换 min（24vp ↔ 80vp）时 Blank 宽度按 min 下限直观伸缩且不溢出。';

export default function ArkUIBlankCase() {
  const [highlight, setHighlight] = useState(true);
  const [minWidth, setMinWidth] = useState(24);
  const [toggled, setToggled] = useState(false);

  return (
    <ArkUiCaseShell
      componentName="Blank"
      title="Blank 弹性空白填充与 min 对照"
      steps={[
        '观察第 1 行铺满宽度工具栏中「左侧标题」与「右侧按钮」被 Blank 自动推至两端（自然弹性填充）。',
        '观察第 2 行「min 下限对照区」（自适应宽度 Row），点击「min: 24vp / 80vp」来回切换，确认浅蓝色 Blank 明显变宽（80vp）并可恢复（24vp）且不溢出卡片。',
        '观察第 3 行固定高度纵向 Column 中，绿色 Blank 将底部状态栏压到底部；可切换「隐藏/高亮 Blank 着色」辅助核对。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Blank === 'function', 'ArkUI.Blank 未正确导出');
        return `Blank 渲染正常 · highlight=${String(highlight)} · min=${minWidth}vp · toggled=${String(toggled)}`;
      }}>
      <ChipRow>
        <ActionButton
          label={highlight ? '隐藏 Blank 着色' : '高亮 Blank 区域'}
          onPress={() => setHighlight((v) => !v)}
        />
        <ActionButton
          label={`min: ${minWidth}vp`}
          onPress={() => {
            setToggled(true);
            setMinWidth((m) => (m === 24 ? 80 : 24));
          }}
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
            space={6}
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding(12),
              ArkModifiers.backgroundColor('#f8fafc'),
              ArkModifiers.borderRadius(10),
            ]}>
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              {`min 下限对照区（自适应宽度 Row，当前 min = ${minWidth}vp）`}
            </ArkUI.Text>
            <ArkUI.Row
              alignItems="center"
              modifiers={[
                ArkModifiers.padding({ horizontal: 10, vertical: 8 }),
                ArkModifiers.backgroundColor('#ffffff'),
                ArkModifiers.borderRadius(8),
              ]}>
              <ArkUI.Text fontSize={14} fontWeight="medium">
                起点
              </ArkUI.Text>
              <ArkUI.Blank
                min={minWidth}
                color={highlight ? '#93c5fd' : 'transparent'}
                modifiers={[ArkModifiers.height(20)]}
              />
              <ArkUI.Text fontSize={14} fontWeight="medium" fontColor="#0a59f7">
                终点
              </ArkUI.Text>
            </ArkUI.Row>
          </ArkUI.Column>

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
