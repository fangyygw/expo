import type { TabsRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Tabs + TabContent 支持顶部/底部页签栏、固定/可滚动页签、自定义 ReactNode TabBar、手势滑动切页、onChange/onTabBarClick 回调及 TabsRef.changeIndex 命令式切页。';

export default function ArkUITabsCase() {
  const tabsRef = useRef<TabsRef>(null);
  const [index, setIndex] = useState(0);
  const [barPosition, setBarPosition] = useState<'start' | 'end'>('start');
  const [lastClick, setLastClick] = useState<number | null>(null);

  return (
    <ArkUiCaseShell
      componentName="Tabs"
      title="Tabs / TabContent 原生页签容器（顶/底栏 + 自定义 TabBar + Ref）"
      steps={[
        '点击页签栏或左右滑动内容区，在「概览 / 组件 / 自定义栏」三页间切换，核对 onChange 索引同步。',
        '观察第 3 个页签使用自定义图标+文字 ArkUI 节点作为 tabBar。',
        '点击「栏位: 顶部 → 底部 / 底部 → 顶部」切换 barPosition；点击「Ref 跳至第 3 页」验证 TabsRef.changeIndex。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Tabs === 'function', 'ArkUI.Tabs 未正确导出');
        assertResult(typeof ArkUI.TabContent === 'function', 'ArkUI.TabContent 未正确导出');
        assertResult(tabsRef.current !== null, 'TabsRef 未挂载');
        return `Tabs index=${index} · barPosition=${barPosition} · lastTabBarClick=${lastClick ?? '无'}`;
      }}>
      <ChipRow>
        <ActionButton
          label={barPosition === 'start' ? '栏位: 顶部 → 底部' : '栏位: 底部 → 顶部'}
          onPress={() => setBarPosition((p) => (p === 'start' ? 'end' : 'start'))}
        />
        <ActionButton
          label="Ref 跳至第 1 页"
          onPress={() => {
            tabsRef.current?.changeIndex(0);
          }}
        />
        <ActionButton
          label="Ref 跳至第 3 页"
          onPress={() => {
            tabsRef.current?.changeIndex(2);
          }}
        />
      </ChipRow>

      <ArkUI.Host style={{ height: 210 }}>
        <ArkUI.Tabs
          ref={tabsRef}
          index={index}
          barPosition={barPosition}
          barMode="fixed"
          scrollable
          animationDuration={220}
          onChange={setIndex}
          onTabBarClick={setLastClick}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.height('100%'),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
            ArkModifiers.clip(true),
          ]}>
          <ArkUI.TabContent tabBar="概览">
            <ArkUI.Column
              space={6}
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.width('100%'),
                ArkModifiers.height('100%'),
                ArkModifiers.backgroundColor('#e8f1ff'),
                ArkModifiers.padding(16),
              ]}>
              <ArkUI.Text fontSize={16} fontWeight="bold" fontColor="#0a59f7">
                第 1 页：概览
              </ArkUI.Text>
              <ArkUI.Text fontSize={13} fontColor="#334155">
                支持原生手势横向滑屏与点击 TabBar 联动切换。
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.TabContent>

          <ArkUI.TabContent tabBar="组件">
            <ArkUI.Column
              space={6}
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.width('100%'),
                ArkModifiers.height('100%'),
                ArkModifiers.backgroundColor('#ecfdf5'),
                ArkModifiers.padding(16),
              ]}>
              <ArkUI.Text fontSize={16} fontWeight="bold" fontColor="#047857">
                第 2 页：原生组件
              </ArkUI.Text>
              <ArkUI.Text fontSize={13} fontColor="#334155">
                每个 TabContent 内部完整承载 ArkUI 子树。
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.TabContent>

          <ArkUI.TabContent
            tabBar={
              <ArkUI.Row space={4} alignItems="center" justifyContent="center">
                <ArkUI.SymbolGlyph
                  name="star_fill"
                  fontSize={14}
                  fontColor={index === 2 ? '#0a59f7' : '#64748b'}
                />
                <ArkUI.Text
                  fontSize={13}
                  fontWeight={index === 2 ? 'bold' : 'normal'}
                  fontColor={index === 2 ? '#0a59f7' : '#64748b'}>
                  自定义栏
                </ArkUI.Text>
              </ArkUI.Row>
            }>
            <ArkUI.Column
              space={6}
              alignItems="center"
              justifyContent="center"
              modifiers={[
                ArkModifiers.width('100%'),
                ArkModifiers.height('100%'),
                ArkModifiers.backgroundColor('#f5f3ff'),
                ArkModifiers.padding(16),
              ]}>
              <ArkUI.Text fontSize={16} fontWeight="bold" fontColor="#6d28d9">
                第 3 页：自定义 TabBar
              </ArkUI.Text>
              <ArkUI.Text fontSize={13} fontColor="#334155">
                本页签由 SymbolGlyph + Text 自定义节点渲染。
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.TabContent>
        </ArkUI.Tabs>
      </ArkUI.Host>

      <DataRow label="当前页索引 / 最近点击" value={`${index} / ${lastClick ?? '无'}`} />
    </ArkUiCaseShell>
  );
}
