import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'DatePicker 支持公历/农历切换（lunar）、起止年份边界约束与 onChange(Date) 实时回调。';

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ArkUIDatePickerCase() {
  const [date, setDate] = useState(() => new Date(2026, 5, 15));
  const [lunar, setLunar] = useState(false);
  const [changeCount, setChangeCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="DatePicker"
      title="DatePicker 原生日期滚轮（公历 / 农历 / 范围）"
      steps={[
        '上下滑动年 / 月 / 日三列滚轮，观察下方所选日期与回调计数实时更新。',
        '点击「切为农历 / 切为公历」观察滚轮在传统农历与公历间切换。',
        '点击「设为 2026-10-01」验证受控日期跳转。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.DatePicker === 'function', 'ArkUI.DatePicker 未正确导出');
        assertResult(!Number.isNaN(date.getTime()), '所选日期无效');
        return `DatePicker selected=${formatDate(date)} · lunar=${String(lunar)} · changes=${changeCount}`;
      }}>
      <ChipRow>
        <ActionButton
          label={lunar ? '切为公历' : '切为农历'}
          onPress={() => setLunar((l) => !l)}
        />
        <ActionButton label="设为 2026-10-01" onPress={() => setDate(new Date(2026, 9, 1))} />
        <ActionButton label="设为 2026-01-01" onPress={() => setDate(new Date(2026, 0, 1))} />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(12),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.DatePicker
            start={new Date(2020, 0, 1)}
            end={new Date(2030, 11, 31)}
            selected={date}
            lunar={lunar}
            onChange={(next) => {
              setDate(next);
              setChangeCount((c) => c + 1);
            }}
            modifiers={[ArkModifiers.width('100%'), ArkModifiers.height(180)]}
          />
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="所选日期 / 历法" value={`${formatDate(date)} / ${lunar ? '农历' : '公历'}`} />
      <DataRow label="onChange 次数" value={String(changeCount)} />
    </ArkUiCaseShell>
  );
}
