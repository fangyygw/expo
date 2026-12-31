import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'TextPicker 支持单列与多列滚轮滑动选择、canLoop 循环开关以及 onChange(value, index) 实时同步选中值。';

const CITIES = ['北京', '上海', '深圳', '杭州', '成都', '西安'];
const SCHEDULE_COLS = [
  ['周一', '周二', '周三', '周四', '周五'],
  ['上午 09:30', '下午 14:00', '晚上 19:30'],
];

export default function ArkUITextPickerCase() {
  const [multi, setMulti] = useState(false);
  const [canLoop, setCanLoop] = useState(true);
  const [singleIdx, setSingleIdx] = useState(2);
  const [multiIdx, setMultiIdx] = useState<number[]>([1, 1]);
  const [lastValue, setLastValue] = useState<string>('深圳');

  return (
    <ArkUiCaseShell
      componentName="TextPicker"
      title="TextPicker 原生文本滚轮（单列 / 多列 / 循环）"
      steps={[
        '上下拨动滚轮切换城市，确认下方「当前选中」实时同步文本与索引。',
        '点击「切为双列滚轮 / 切为单列滚轮」切换为星期 + 时段两列选择，分别拨动两列核对数组回调。',
        '点击「canLoop: true / false」对比首尾衔接与边界止停效果。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.TextPicker === 'function', 'ArkUI.TextPicker 未正确导出');
        return `TextPicker mode=${multi ? 'multi' : 'single'} · canLoop=${String(canLoop)} · selected="${lastValue}"`;
      }}>
      <ChipRow>
        <ActionButton
          label={multi ? '切为单列滚轮' : '切为双列滚轮'}
          onPress={() => {
            setMulti((m) => {
              const next = !m;
              setLastValue(
                next
                  ? `${SCHEDULE_COLS[0]![multiIdx[0] ?? 0]} · ${SCHEDULE_COLS[1]![multiIdx[1] ?? 0]}`
                  : (CITIES[singleIdx] ?? '')
              );
              return next;
            });
          }}
        />
        <ActionButton
          label={`canLoop: ${String(canLoop)}`}
          onPress={() => setCanLoop((l) => !l)}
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
          {multi ? (
            <ArkUI.TextPicker
              key="multi"
              range={SCHEDULE_COLS}
              selected={multiIdx}
              canLoop={canLoop}
              defaultPickerItemHeight={40}
              onChange={(val, idx) => {
                if (Array.isArray(idx)) setMultiIdx(idx);
                setLastValue(Array.isArray(val) ? val.join(' · ') : String(val));
              }}
              modifiers={[ArkModifiers.width('100%'), ArkModifiers.height(170)]}
            />
          ) : (
            <ArkUI.TextPicker
              key="single"
              range={CITIES}
              selected={singleIdx}
              canLoop={canLoop}
              defaultPickerItemHeight={40}
              onChange={(val, idx) => {
                if (typeof idx === 'number') setSingleIdx(idx);
                setLastValue(String(val));
              }}
              modifiers={[ArkModifiers.width('100%'), ArkModifiers.height(170)]}
            />
          )}
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="模式 / 当前选中" value={`${multi ? '双列' : '单列'} / ${lastValue}`} />
    </ArkUiCaseShell>
  );
}
