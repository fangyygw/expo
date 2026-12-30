import type { ArkRefreshState } from '@expo/ui/ark-ui';
import { useEffect, useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Refresh 支持原生下拉刷新指示器、promptText 提示语、onStateChange 状态流转（drag→overDrag→refresh→done）及 onRefreshing 受控复位。';

export default function ArkUIRefreshCase() {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshState, setRefreshState] = useState<ArkRefreshState>('inactive');
  const [refreshCount, setRefreshCount] = useState(0);
  const [items, setItems] = useState(['初始动态 #1', '初始动态 #2', '初始动态 #3']);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function startRefresh() {
    setRefreshing(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setRefreshCount((c) => {
        const next = c + 1;
        setItems((prev) => [`第 ${next} 次刷新新增条目`, ...prev.slice(0, 4)]);
        return next;
      });
      setRefreshing(false);
    }, 900);
  }

  return (
    <ArkUiCaseShell
      componentName="Refresh"
      title="Refresh 原生下拉刷新容器"
      steps={[
        '在下方淡蓝卡片区域内手指下滑触发原生下拉刷新，观察状态流转与刷新动效，约 0.9 秒后自动复位并新增顶部条目。',
        '也可以点击「编程触发刷新」验证 refreshing 受控状态驱动原生刷新头展开与收起。',
        '点击「记录并校验组件状态」，核对刷新状态与计数。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Refresh === 'function', 'ArkUI.Refresh 未正确导出');
        return `Refresh refreshing=${String(refreshing)} · state=${refreshState} · count=${refreshCount} · items=${items.length}`;
      }}>
      <ChipRow>
        <ActionButton label="编程触发刷新" disabled={refreshing} onPress={startRefresh} />
        <ActionButton
          label="立即停止刷新"
          disabled={!refreshing}
          onPress={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            setRefreshing(false);
          }}
        />
      </ChipRow>

      <ArkUI.Host style={{ height: 220 }}>
        <ArkUI.Refresh
          refreshing={refreshing}
          promptText="正在刷新 ArkUI 列表..."
          pullDownRatio={0.7}
          refreshOffset={64}
          pullToRefresh
          onStateChange={setRefreshState}
          onRefreshing={startRefresh}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.height('100%'),
            ArkModifiers.backgroundColor('#f1f5f9'),
            ArkModifiers.borderRadius(12),
            ArkModifiers.clip(true),
          ]}>
          <ArkUI.List
            space={8}
            edgeEffect="none"
            nestedScroll="selfFirst"
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.height('100%'),
              ArkModifiers.padding(12),
            ]}>
            {items.map((item, idx) => (
              <ArkUI.ListItem key={`${item}_${idx}`}>
                <ArkUI.Row
                  alignItems="center"
                  modifiers={[
                    ArkModifiers.width('100%'),
                    ArkModifiers.padding({ horizontal: 12, vertical: 10 }),
                    ArkModifiers.backgroundColor('#ffffff'),
                    ArkModifiers.borderRadius(10),
                  ]}>
                  <ArkUI.Text fontSize={14} fontWeight="medium" fontColor="#182431">
                    {item}
                  </ArkUI.Text>
                </ArkUI.Row>
              </ArkUI.ListItem>
            ))}
          </ArkUI.List>
        </ArkUI.Refresh>
      </ArkUI.Host>

      <DataRow label="refreshing / state" value={`${String(refreshing)} / ${refreshState}`} />
      <DataRow label="累计完成刷新次数" value={String(refreshCount)} />
    </ArkUiCaseShell>
  );
}
