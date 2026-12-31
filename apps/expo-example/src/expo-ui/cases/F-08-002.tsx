import type { SearchRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Search 渲染鸿蒙原生搜索栏（含放大镜图标、尾部搜索按钮、清除按钮），支持实时过滤、onSubmit 提交与 SearchRef 控制。';

const CATALOG = ['ArkUI Column', 'ArkUI Row', 'ArkUI Button', 'ArkUI List', 'ArkUI Sheet', 'ArkUI Menu'];

export default function ArkUISearchCase() {
  const searchRef = useRef<SearchRef>(null);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('未提交');
  const [focused, setFocused] = useState(false);

  const matched = CATALOG.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <ArkUiCaseShell
      componentName="Search"
      title="Search 鸿蒙原生搜索栏"
      steps={[
        '在搜索框内输入关键字（如 Button 或 List），观察下方匹配结果实时过滤。',
        '点击右侧「搜索」按钮或键盘搜索键，确认 onSubmit 回调记录当前查询词。',
        '点击「ref.focus()」「填入 Button」「ref.clear()」「ref.blur()」验证 SearchRef 控制与清除按钮。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Search === 'function', 'ArkUI.Search 未正确导出');
        assertResult(searchRef.current !== null, 'SearchRef 未挂载');
        return `Search query="${query}" · 命中=${matched.length}/${CATALOG.length} · submitted="${submitted}"`;
      }}>
      <ChipRow>
        <ActionButton label="ref.focus()" onPress={() => searchRef.current?.focus()} />
        <ActionButton label="填入 Button" onPress={() => setQuery('Button')} />
        <ActionButton label="ref.clear()" onPress={() => searchRef.current?.clear()} />
        <ActionButton label="ref.blur()" onPress={() => searchRef.current?.blur()} />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={10}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Search
            ref={searchRef}
            value={query}
            placeholder="搜索 ArkUI 组件..."
            searchButton="搜索"
            caretColor="#0a59f7"
            cancelButton="input"
            onChange={setQuery}
            onSubmit={setSubmitted}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            modifiers={[ArkModifiers.width('100%'), ArkModifiers.height(42)]}
          />
          <ArkUI.Column space={4} modifiers={[ArkModifiers.width('100%')]}>
            {matched.length > 0 ? (
              matched.map((item) => (
                <ArkUI.Text
                  key={item}
                  fontSize={13}
                  modifiers={[
                    ArkModifiers.width('100%'),
                    ArkModifiers.padding({ horizontal: 10, vertical: 6 }),
                    ArkModifiers.backgroundColor('#ffffff'),
                    ArkModifiers.borderRadius(6),
                  ]}>
                  {item}
                </ArkUI.Text>
              ))
            ) : (
              <ArkUI.Text fontSize={13} fontColor="#94a3b8">
                无匹配结果
              </ArkUI.Text>
            )}
          </ArkUI.Column>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前查询 / 焦点" value={`"${query}" / ${focused ? 'focused' : 'blurred'}`} />
      <DataRow label="最近提交 / 命中数" value={`"${submitted}" / ${matched.length} 条`} />
    </ArkUiCaseShell>
  );
}
