import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'TimePicker 支持 24/12 小时制切换（useMilitaryTime）、时分/时分秒格式（format）与 onChange({ hour, minute, second, date }) 实时回调。';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export default function ArkUITimePickerCase() {
  const [time, setTime] = useState(() => new Date(2026, 0, 1, 14, 30, 15));
  const [military, setMilitary] = useState(true);
  const [withSeconds, setWithSeconds] = useState(false);
  const [display, setDisplay] = useState('14:30:15');
  const [changeCount, setChangeCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="TimePicker"
      title="TimePicker 原生时间滚轮（24H/12H / 时分秒）"
      steps={[
        '拨动时 / 分滚轮，确认「所选时间」读数与 onChange 次数实时更新。',
        '点击「切为 12 小时制」观察出现上午/下午列；点击「开启秒列」展示时:分:秒三列滚轮。',
        '点击「记录并校验组件状态」，核对所选时间格式正确。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.TimePicker === 'function', 'ArkUI.TimePicker 未正确导出');
        return `TimePicker value=${display} · 24h=${String(military)} · format=${withSeconds ? 'hourMinuteSecond' : 'hourMinute'} · changes=${changeCount}`;
      }}>
      <ChipRow>
        <ActionButton
          label={military ? '切为 12 小时制' : '切为 24 小时制'}
          onPress={() => setMilitary((m) => !m)}
        />
        <ActionButton
          label={withSeconds ? '隐藏秒列' : '开启秒列'}
          onPress={() => setWithSeconds((s) => !s)}
        />
        <ActionButton
          label="设为 09:05:00"
          onPress={() => {
            setTime(new Date(2026, 0, 1, 9, 5, 0));
            setDisplay('09:05:00');
          }}
        />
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
          <ArkUI.TimePicker
            key={withSeconds ? 'hms' : 'hm'}
            selected={time}
            format={withSeconds ? 'hourMinuteSecond' : 'hourMinute'}
            useMilitaryTime={military}
            loop
            onChange={(ev) => {
              setTime(ev.date);
              setDisplay(`${pad2(ev.hour)}:${pad2(ev.minute)}:${pad2(ev.second)}`);
              setChangeCount((c) => c + 1);
            }}
            modifiers={[ArkModifiers.width('100%'), ArkModifiers.height(170)]}
          />
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="所选时间 / 制式" value={`${display} / ${military ? '24H' : '12H'}`} />
      <DataRow label="onChange 次数" value={String(changeCount)} />
    </ArkUiCaseShell>
  );
}
