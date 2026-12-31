import type { ListRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'List + ListItemGroup + ListItem 支持吸顶分组头、尾注、分割线、单列/双列 lanes、点击选中、onScrollIndex 与 ListRef.scrollToIndex。';

const GROUPS = [
  { title: '第一组 · 布局', footer: '共 4 项', items: ['Column', 'Row', 'Stack', 'Scroll'] },
  { title: '第二组 · 交互', footer: '共 4 项', items: ['Button', 'Toggle', 'Slider', 'Select'] },
];

export default function ArkUIListCase() {
  const listRef = useRef<ListRef>(null);
  const [lanes, setLanes] = useState(1);
  const [selectedKey, setSelectedKey] = useState('0-0');
  const [range, setRange] = useState('未滚动');

  return (
    <ArkUiCaseShell
      componentName="List"
      title="List / ListItem / ListItemGroup 原生列表"
      steps={[
        '上下滑动列表，观察吸顶分组头（sticky="header"）和 onScrollIndex 可见索引回显。',
        '点击任意列表行切换选中高亮，点击「列数 lanes: 1/2」验证 lanes 多列排布。',
        '点击「scrollToIndex(1)」与「回顶部」验证 ListRef 命令式滚动。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(
          typeof ArkUI.List === 'function' &&
            typeof ArkUI.ListItem === 'function' &&
            typeof ArkUI.ListItemGroup === 'function',
          'List / ListItem / ListItemGroup 导出不完整'
        );
        assertResult(listRef.current !== null, 'ListRef 未挂载');
        return `List lanes=${lanes} · 当前选中=${selectedKey} · 可见范围=${range}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`列数 lanes: ${lanes}`}
          onPress={() => setLanes((n) => (n === 1 ? 2 : 1))}
        />
        <ActionButton
          label="scrollToIndex(1)"
          onPress={() => listRef.current?.scrollToIndex({ index: 1, animated: true, align: 'start' })}
        />
        <ActionButton
          label="回顶部"
          onPress={() => listRef.current?.scrollEdge('top')}
        />
      </ChipRow>

      <ArkUI.Host style={{ height: 240 }}>
        <ArkUI.List
          ref={listRef}
          space={8}
          lanes={lanes}
          sticky="header"
          scrollBar="auto"
          edgeEffect="spring"
          nestedScroll="selfFirst"
          onScrollIndex={(e) => setRange(`${e.start}..${e.end} (center:${e.center})`)}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.height('100%'),
            ArkModifiers.backgroundColor('#f1f5f9'),
            ArkModifiers.borderRadius(12),
            ArkModifiers.padding(8),
          ]}>
          {GROUPS.map((group, gIdx) => (
            <ArkUI.ListItemGroup
              key={group.title}
              space={4}
              divider={{ strokeWidth: 1, color: '#e2e8f0', startMargin: 12, endMargin: 12 }}
              header={
                <ArkUI.Row
                  modifiers={[
                    ArkModifiers.width('100%'),
                    ArkModifiers.padding({ horizontal: 10, vertical: 6 }),
                    ArkModifiers.backgroundColor('#dbeafe'),
                    ArkModifiers.borderRadius(6),
                  ]}>
                  <ArkUI.Text fontSize={13} fontWeight="bold" fontColor="#1d4ed8">
                    {group.title}
                  </ArkUI.Text>
                </ArkUI.Row>
              }
              footer={
                <ArkUI.Text
                  fontSize={11}
                  fontColor="#64748b"
                  modifiers={[ArkModifiers.padding({ horizontal: 10, vertical: 4 })]}>
                  {group.footer}
                </ArkUI.Text>
              }>
              {group.items.map((label, iIdx) => {
                const key = `${gIdx}-${iIdx}`;
                const active = selectedKey === key;
                return (
                  <ArkUI.ListItem
                    key={key}
                    selected={active}
                    modifiers={[
                      ArkModifiers.backgroundColor(active ? '#eff6ff' : '#ffffff'),
                      ArkModifiers.borderRadius(8),
                      ArkModifiers.padding({ horizontal: 12, vertical: 10 }),
                      ArkModifiers.onClick(() => setSelectedKey(key)),
                    ]}>
                    <ArkUI.Row alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
                      <ArkUI.Text
                        fontSize={14}
                        fontWeight={active ? 'bold' : 'normal'}
                        fontColor={active ? '#0a59f7' : '#1e293b'}>
                        {label}
                      </ArkUI.Text>
                      <ArkUI.Blank />
                      <ArkUI.Text fontSize={11} fontColor={active ? '#0a59f7' : '#94a3b8'}>
                        {active ? '已选中' : '点击选择'}
                      </ArkUI.Text>
                    </ArkUI.Row>
                  </ArkUI.ListItem>
                );
              })}
            </ArkUI.ListItemGroup>
          ))}
        </ArkUI.List>
      </ArkUI.Host>

      <DataRow label="选中项 / 列数" value={`${selectedKey} / lanes=${lanes}`} />
      <DataRow label="onScrollIndex" value={range} />
    </ArkUiCaseShell>
  );
}
