import type { ScrollRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Scroll 支持纵向/横向滚动、滚动条显示策略、回弹效果、onScroll/onReachEnd 回调，以及 ScrollRef 命令式 scrollTo/scrollBy/scrollEdge。';

export default function ArkUIScrollCase() {
  const scrollRef = useRef<ScrollRef>(null);
  const [horizontal, setHorizontal] = useState(false);
  const [barState, setBarState] = useState<'on' | 'auto' | 'off'>('on');
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [edgeLog, setEdgeLog] = useState('未触发');

  return (
    <ArkUiCaseShell
      componentName="Scroll"
      title="Scroll 原生滚动容器"
      steps={[
        '拖动预览区滚动内容，观察实时滚动偏移量与边缘回调更新。',
        '点击「scrollTo(160)」「scrollBy(+80)」「到起始」「到末尾」验证 ScrollRef 命令式控制。',
        '点击「切为横向 / 切为纵向」与「滚动条」按钮，确认切换流畅无崩溃。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Scroll === 'function', 'ArkUI.Scroll 未正确导出');
        assertResult(scrollRef.current !== null, 'ScrollRef 未挂载');
        return `Scroll 方向=${horizontal ? 'horizontal' : 'vertical'} · bar=${barState} · 偏移=(${offset.x.toFixed(1)}, ${offset.y.toFixed(1)}) · 边缘=${edgeLog}`;
      }}>
      <ChipRow>
        <ActionButton
          label={horizontal ? '切为纵向' : '切为横向'}
          onPress={() => {
            setHorizontal((h) => !h);
            setOffset({ x: 0, y: 0 });
          }}
        />
        <ActionButton
          label={`滚动条: ${barState}`}
          onPress={() => setBarState((b) => (b === 'on' ? 'auto' : b === 'auto' ? 'off' : 'on'))}
        />
        <ActionButton
          label="scrollTo(160)"
          onPress={() =>
            scrollRef.current?.scrollTo(
              horizontal ? { x: 160, y: 0, animated: true } : { x: 0, y: 160, animated: true }
            )
          }
        />
        <ActionButton
          label="scrollBy(+80)"
          onPress={() =>
            scrollRef.current?.scrollBy(horizontal ? { dx: 80, dy: 0 } : { dx: 0, dy: 80 })
          }
        />
        <ActionButton
          label="到起始"
          onPress={() => scrollRef.current?.scrollEdge(horizontal ? 'start' : 'top')}
        />
        <ActionButton
          label="到末尾"
          onPress={() => scrollRef.current?.scrollEdge(horizontal ? 'end' : 'bottom')}
        />
      </ChipRow>

      <ArkUI.Host style={{ height: horizontal ? 110 : 180 }}>
        <ArkUI.Scroll
          ref={scrollRef}
          scrollable={horizontal ? 'horizontal' : 'vertical'}
          scrollBar={barState}
          scrollBarColor="#0a59f7"
          scrollBarWidth={4}
          edgeEffect="spring"
          nestedScroll="selfFirst"
          onScroll={(e) => setOffset({ x: e.xOffset, y: e.yOffset })}
          onScrollEdge={(edge) => setEdgeLog(`edge:${edge}`)}
          onReachStart={() => setEdgeLog('reachStart')}
          onReachEnd={() => setEdgeLog('reachEnd')}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.height('100%'),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
            ArkModifiers.border({ width: 1, color: '#cbd5e1', radius: 12 }),
          ]}>
          {horizontal ? (
            <ArkUI.Row space={10} modifiers={[ArkModifiers.padding(12)]}>
              {Array.from({ length: 10 }, (_, idx) => (
                <ArkUI.Column
                  key={idx}
                  alignItems="center"
                  justifyContent="center"
                  modifiers={[
                    ArkModifiers.size({ width: 92, height: 76 }),
                    ArkModifiers.backgroundColor(idx % 2 === 0 ? '#2563eb' : '#0ea5e9'),
                    ArkModifiers.borderRadius(10),
                  ]}>
                  <ArkUI.Text fontColor="#ffffff" fontWeight="bold">
                    {`卡片 ${idx + 1}`}
                  </ArkUI.Text>
                </ArkUI.Column>
              ))}
            </ArkUI.Row>
          ) : (
            <ArkUI.Column space={8} modifiers={[ArkModifiers.width('100%'), ArkModifiers.padding(12)]}>
              {Array.from({ length: 12 }, (_, idx) => (
                <ArkUI.Row
                  key={idx}
                  alignItems="center"
                  modifiers={[
                    ArkModifiers.width('100%'),
                    ArkModifiers.padding({ horizontal: 12, vertical: 10 }),
                    ArkModifiers.backgroundColor(idx % 2 === 0 ? '#e0f2fe' : '#f1f5f9'),
                    ArkModifiers.borderRadius(8),
                  ]}>
                  <ArkUI.Text fontSize={14} fontWeight="medium">
                    {`原生滚动条目 #${idx + 1}`}
                  </ArkUI.Text>
                  <ArkUI.Blank />
                  <ArkUI.Text fontSize={12} fontColor="#64748b">
                    ArkUI Scroll
                  </ArkUI.Text>
                </ArkUI.Row>
              ))}
            </ArkUI.Column>
          )}
        </ArkUI.Scroll>
      </ArkUI.Host>

      <DataRow label="onScroll 增量" value={`dx=${offset.x.toFixed(1)}, dy=${offset.y.toFixed(1)}`} />
      <DataRow label="最近边缘事件" value={edgeLog} />
    </ArkUiCaseShell>
  );
}
