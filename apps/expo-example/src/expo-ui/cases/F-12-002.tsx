import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Radio 支持同组（group）互斥单选、tick/dot 指示样式、自定义选中着色及 onChange 回调同步。';

const OPTIONS = [
  { value: 'standard', label: '标准配送（次日达）' },
  { value: 'express', label: '极速配送（2 小时达）' },
  { value: 'pickup', label: '门店自提（免运费）' },
];

export default function ArkUIRadioCase() {
  const [selected, setSelected] = useState('standard');
  const [indicatorType, setIndicatorType] = useState<'dot' | 'tick'>('dot');
  const [changeCount, setChangeCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="Radio"
      title="Radio 原生单选框（分组互斥 / 指示样式）"
      steps={[
        '依次点击三个原生单选框，确认同组仅有一个被选中且「当前选项」实时更新。',
        '点击「切换指示样式」对比圆点（dot）与勾选（tick）两种原生风格。',
        '点击「编程切至门店自提」验证受控状态同步。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Radio === 'function', 'ArkUI.Radio 未正确导出');
        return `Radio selected=${selected} · indicatorType=${indicatorType} · changes=${changeCount}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`样式: ${indicatorType}`}
          onPress={() => setIndicatorType((t) => (t === 'dot' ? 'tick' : 'dot'))}
        />
        <ActionButton label="切至门店自提" onPress={() => setSelected('pickup')} />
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
          {OPTIONS.map((opt) => (
            <ArkUI.Row
              key={opt.value}
              space={10}
              alignItems="center"
              modifiers={[
                ArkModifiers.width('100%'),
                ArkModifiers.padding({ horizontal: 12, vertical: 8 }),
                ArkModifiers.backgroundColor(selected === opt.value ? '#e8f1ff' : '#ffffff'),
                ArkModifiers.borderRadius(10),
                ArkModifiers.onClick(() => {
                  if (selected !== opt.value) {
                    setSelected(opt.value);
                    setChangeCount((c) => c + 1);
                  }
                }),
              ]}>
              <ArkUI.Radio
                value={opt.value}
                group="delivery_plan"
                checked={selected === opt.value}
                indicatorType={indicatorType}
                checkedBackgroundColor="#0a59f7"
                uncheckedBorderColor="#94a3b8"
                indicatorColor="#ffffff"
                onChange={(isChecked) => {
                  if (isChecked && selected !== opt.value) {
                    setSelected(opt.value);
                    setChangeCount((c) => c + 1);
                  }
                }}
              />
              <ArkUI.Text
                fontSize={14}
                fontWeight={selected === opt.value ? 'bold' : 'normal'}
                fontColor="#182431">
                {opt.label}
              </ArkUI.Text>
            </ArkUI.Row>
          ))}
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前选中 / 切换次数" value={`${selected} / ${changeCount}`} />
    </ArkUiCaseShell>
  );
}
