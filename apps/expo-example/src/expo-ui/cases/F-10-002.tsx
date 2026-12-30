import type { ScrollRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Grid + GridItem 支持 columnsTemplate、行列间距、跨列跨行合并（columnStart/columnEnd）及点击选中高亮。';

const CELLS = [
  { id: 'hero', label: '跨 2 列主卡片', color: '#0a59f7', spanCols: true },
  { id: 'c2', label: '卡片 2', color: '#0f766e', spanCols: false },
  { id: 'c3', label: '卡片 3', color: '#7c3aed', spanCols: false },
  { id: 'c4', label: '卡片 4', color: '#d97706', spanCols: false },
  { id: 'c5', label: '卡片 5', color: '#e11d48', spanCols: false },
  { id: 'c6', label: '卡片 6', color: '#2563eb', spanCols: false },
  { id: 'c7', label: '卡片 7', color: '#059669', spanCols: false },
  { id: 'c8', label: '卡片 8', color: '#4f46e5', spanCols: false },
];

export default function ArkUIGridCase() {
  const gridRef = useRef<ScrollRef>(null);
  const [cols, setCols] = useState<'3' | '2'>('3');
  const [gap, setGap] = useState(8);
  const [activeId, setActiveId] = useState('hero');

  const template = cols === '3' ? '1fr 1fr 1fr' : '1fr 1fr';

  return (
    <ArkUiCaseShell
      componentName="Grid"
      title="Grid / GridItem 网格布局（列模板 / 跨列合并 / 滚动）"
      steps={[
        '观察首张「跨 2 列主卡片」占据前两列，其余卡片按 3 列等宽排列。',
        '点击任意网格卡片切换选中边框高亮；切换 2 列 / 3 列模板与网格间距观察重排。',
        '点击「滚到底部 / 滚回顶部」验证 Grid 的 ScrollRef 滚动控制。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Grid === 'function', 'ArkUI.Grid 未正确导出');
        assertResult(typeof ArkUI.GridItem === 'function', 'ArkUI.GridItem 未正确导出');
        assertResult(gridRef.current !== null, 'Grid ScrollRef 未挂载');
        return `Grid columnsTemplate="${template}" · gap=${gap}vp · selected=${activeId}`;
      }}>
      <ChipRow>
        <ActionButton
          label={cols === '3' ? '切为 2 列' : '切为 3 列'}
          onPress={() => setCols((c) => (c === '3' ? '2' : '3'))}
        />
        <ActionButton
          label={`间距: ${gap}vp`}
          onPress={() => setGap((g) => (g === 8 ? 14 : 8))}
        />
        <ActionButton label="滚到底部" onPress={() => gridRef.current?.scrollEdge('bottom')} />
        <ActionButton label="滚回顶部" onPress={() => gridRef.current?.scrollEdge('top')} />
      </ChipRow>

      <ArkUI.Host style={{ height: 220 }}>
        <ArkUI.Grid
          ref={gridRef}
          columnsTemplate={template}
          columnsGap={gap}
          rowsGap={gap}
          scrollBar="auto"
          edgeEffect="spring"
          nestedScroll="selfFirst"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.height('100%'),
            ArkModifiers.padding(10),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          {CELLS.map((cell) => {
            const isSelected = activeId === cell.id;
            return (
              <ArkUI.GridItem
                key={cell.id}
                columnStart={cell.spanCols ? 0 : undefined}
                columnEnd={cell.spanCols ? 1 : undefined}
                selected={isSelected}
                modifiers={[
                  ArkModifiers.height(64),
                  ArkModifiers.backgroundColor(cell.color),
                  ArkModifiers.borderRadius(10),
                  isSelected
                    ? ArkModifiers.border({ width: 3, color: '#fbbf24', radius: 10 })
                    : false,
                  ArkModifiers.onClick(() => setActiveId(cell.id)),
                ]}>
                <ArkUI.Column
                  alignItems="center"
                  justifyContent="center"
                  modifiers={[ArkModifiers.width('100%'), ArkModifiers.height('100%')]}>
                  <ArkUI.Text fontSize={13} fontWeight="bold" fontColor="#ffffff">
                    {cell.label}
                  </ArkUI.Text>
                  <ArkUI.Text fontSize={11} fontColor="#e2e8f0">
                    {isSelected ? '已选中' : '点击选中'}
                  </ArkUI.Text>
                </ArkUI.Column>
              </ArkUI.GridItem>
            );
          })}
        </ArkUI.Grid>
      </ArkUI.Host>

      <DataRow label="当前模板 / 选中项" value={`${template} / ${activeId}`} />
    </ArkUiCaseShell>
  );
}
