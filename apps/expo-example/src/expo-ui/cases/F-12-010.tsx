import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'CalendarPicker 展示原生日期触发框，点击弹出系统月历视图并支持对齐方位切换与 onChange(Date) 回调。';

const ALIGNS = ['start', 'center', 'end'] as const;

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function ArkUICalendarPickerCase() {
  const [selected, setSelected] = useState(() => new Date(2026, 7, 20));
  const [alignIdx, setAlignIdx] = useState(1);
  const [changeCount, setChangeCount] = useState(0);

  const edgeAlign = ALIGNS[alignIdx]!;

  return (
    <ArkUiCaseShell
      componentName="CalendarPicker"
      title="CalendarPicker 原生下拉日历选择器"
      steps={[
        '点击下方蓝字日期入口，弹出鸿蒙系统月历弹窗并任选一天，确认所选日期同步更新。',
        '切换「弹窗对齐（start / center / end）」后再次点击日历入口观察对齐变化。',
        '点击「记录并校验组件状态」，核对 CalendarPicker 日期值。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.CalendarPicker === 'function', 'ArkUI.CalendarPicker 未正确导出');
        return `CalendarPicker selected=${formatDate(selected)} · edgeAlign=${edgeAlign} · changes=${changeCount}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`弹窗对齐: ${edgeAlign}`}
          onPress={() => setAlignIdx((i) => (i + 1) % ALIGNS.length)}
        />
        <ActionButton label="重置 2026-08-20" onPress={() => setSelected(new Date(2026, 7, 20))} />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Row
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(16),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Column space={2} modifiers={[ArkModifiers.layoutWeight(1)]}>
            <ArkUI.Text fontSize={14} fontWeight="bold" fontColor="#182431">
              预约日期
            </ArkUI.Text>
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              点击右侧日期框打开系统月历
            </ArkUI.Text>
          </ArkUI.Column>
          <ArkUI.CalendarPicker
            selected={selected}
            hintRadius={16}
            edgeAlign={edgeAlign}
            fontColor="#0a59f7"
            fontSize={16}
            onChange={(next) => {
              setSelected(next);
              setChangeCount((c) => c + 1);
            }}
          />
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="当前日期 / 对齐" value={`${formatDate(selected)} / ${edgeAlign}`} />
      <DataRow label="onChange 次数" value={String(changeCount)} />
    </ArkUiCaseShell>
  );
}
