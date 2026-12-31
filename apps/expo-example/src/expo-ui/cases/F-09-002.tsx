import type { ArkMenuItem } from '@expo/ui/ark-ui';
import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Menu 支持点击触发、长按上下文菜单（bindContextMenu）与受控触发，支持分组标题、勾选态、快捷键文案、二级子菜单、禁用项与危险项，且准确回调 onSelect。';

export default function ArkUIMenuCase() {
  const [selectedSort, setSelectedSort] = useState<'time' | 'name'>('time');
  const [controlledOpen, setControlledOpen] = useState(false);
  const [lastAction, setLastAction] = useState('尚未选择');
  const [lifecycle, setLifecycle] = useState('idle');

  const items: ArkMenuItem[] = [
    { id: 'copy', title: '复制链接', labelInfo: '⌘C' },
    {
      id: 'sort',
      title: '排序方式',
      subitems: [
        { id: 'sort_time', title: '按时间排序', selected: selectedSort === 'time' },
        { id: 'sort_name', title: '按名称排序', selected: selectedSort === 'name' },
      ],
    },
    { id: 'disabled_item', title: '归档（禁用项）', disabled: true },
    { id: 'delete', title: '删除项目', destructive: true },
  ];

  const handleSelect = (id: string) => {
    setLastAction(id);
    if (id === 'sort_time') setSelectedSort('time');
    if (id === 'sort_name') setSelectedSort('name');
    setControlledOpen(false);
  };

  return (
    <ArkUiCaseShell
      componentName="Menu"
      title="Menu 原生菜单（点击 / 长按 / 子菜单 / 受控）"
      steps={[
        '点击「点击弹出菜单 ▾」按钮，展开二级子菜单「排序方式」切换勾选态，或点击复制/删除项核对 onSelect 回显。',
        '长按中间灰色卡片测试 trigger="longPress" 原生上下文菜单。',
        '点击上方「受控弹出菜单」测试 trigger="controlled" 编程打开。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Menu === 'function', 'ArkUI.Menu 未正确导出');
        return `Menu 最近选择=${lastAction} · 排序=${selectedSort} · 生命周期=${lifecycle}`;
      }}>
      <ChipRow>
        <ActionButton label="受控弹出菜单" onPress={() => setControlledOpen(true)} />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={12}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Row space={10} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Menu
              title="文件操作"
              trigger="click"
              placement="bottomLeft"
              items={items}
              onSelect={handleSelect}
              onAppear={() => setLifecycle('appear')}
              onDisappear={() => setLifecycle('disappear')}>
              <ArkUI.Button label="点击弹出菜单 ▾" buttonStyle="emphasized" />
            </ArkUI.Menu>

            <ArkUI.Menu
              title="受控菜单"
              trigger="controlled"
              isOpen={controlledOpen}
              items={items}
              onSelect={handleSelect}
              onDisappear={() => {
                setControlledOpen(false);
                setLifecycle('controlled:disappear');
              }}>
              <ArkUI.Text
                fontSize={12}
                fontColor="#0a59f7"
                modifiers={[
                  ArkModifiers.padding({ horizontal: 10, vertical: 8 }),
                  ArkModifiers.backgroundColor('#dbeafe'),
                  ArkModifiers.borderRadius(8),
                ]}>
                受控锚点
              </ArkUI.Text>
            </ArkUI.Menu>
          </ArkUI.Row>

          <ArkUI.Menu
            title="长按上下文菜单"
            trigger="longPress"
            items={items}
            onSelect={handleSelect}
            onAppear={() => setLifecycle('longPress:appear')}
            onDisappear={() => setLifecycle('longPress:disappear')}>
            <ArkUI.Row
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.width('100%'),
                ArkModifiers.height(52),
                ArkModifiers.backgroundColor('#e2e8f0'),
                ArkModifiers.borderRadius(10),
              ]}>
              <ArkUI.Text fontSize={13} fontColor="#334155">
                长按此处弹出原生 bindContextMenu
              </ArkUI.Text>
            </ArkUI.Row>
          </ArkUI.Menu>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="最近选中项 / 排序" value={`${lastAction} / ${selectedSort}`} />
      <DataRow label="菜单生命周期" value={lifecycle} />
    </ArkUiCaseShell>
  );
}
