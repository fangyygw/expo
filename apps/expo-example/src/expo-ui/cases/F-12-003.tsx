import type { CheckboxGroupChangeEvent } from '@expo/ui/ark-ui';
import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'CheckboxGroup 与同 group 的 Checkbox 双向联动，支持全选（all）、半选（part）、全不选（none）及 onChange 上报选中名称数组与状态。';

const ITEMS = [
  { name: 'arkts', label: 'ArkTS 声明式渲染' },
  { name: 'modifiers', label: '26 个链式修饰符' },
  { name: 'dialogs', label: '原生弹窗与选择器' },
];

export default function ArkUICheckboxGroupCase() {
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({
    arkts: true,
    modifiers: false,
    dialogs: false,
  });
  const [selectAllProp, setSelectAllProp] = useState<boolean | undefined>(undefined);
  const [shape, setShape] = useState<'circle' | 'roundedSquare'>('roundedSquare');
  const [groupEvent, setGroupEvent] = useState<CheckboxGroupChangeEvent>({
    name: ['arkts'],
    status: 'part',
  });

  return (
    <ArkUiCaseShell
      componentName="CheckboxGroup"
      title="CheckboxGroup 复选框全选组（全选 / 半选 / 联动）"
      steps={[
        '点击顶部的「全选」CheckboxGroup，观察下方 3 个子 Checkbox 一键全选或全不选。',
        '单独勾选或取消任意 1 个子项，观察顶部 CheckboxGroup 进入半选（part）态且下方日志同步名称数组。',
        '点击「形状: roundedSquare / circle」验证复选框形状同步生效。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.CheckboxGroup === 'function', 'ArkUI.CheckboxGroup 未正确导出');
        return `CheckboxGroup status=${groupEvent.status} · selected=[${groupEvent.name.join(',')}] · shape=${shape}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`形状: ${shape}`}
          onPress={() => setShape((s) => (s === 'circle' ? 'roundedSquare' : 'circle'))}
        />
        <ActionButton
          label="全部选中"
          onPress={() => {
            setSelectAllProp(true);
            setSelectedMap({ arkts: true, modifiers: true, dialogs: true });
          }}
        />
        <ActionButton
          label="全部取消"
          onPress={() => {
            setSelectAllProp(false);
            setSelectedMap({ arkts: false, modifiers: false, dialogs: false });
          }}
        />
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
          <ArkUI.Row space={10} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.CheckboxGroup
              group="ark_features"
              selectAll={selectAllProp}
              selectedColor="#0a59f7"
              unselectedColor="#94a3b8"
              shape={shape}
              onChange={(event) => {
                setGroupEvent(event);
                setSelectAllProp(undefined);
                const next: Record<string, boolean> = {};
                for (const item of ITEMS) {
                  next[item.name] = event.name.includes(item.name);
                }
                setSelectedMap(next);
              }}
            />
            <ArkUI.Text fontSize={15} fontWeight="bold" fontColor="#182431">
              全选 ArkUI 核心特性
            </ArkUI.Text>
          </ArkUI.Row>

          <ArkUI.Divider />

          {ITEMS.map((item) => (
            <ArkUI.Row
              key={item.name}
              space={10}
              alignItems="center"
              modifiers={[ArkModifiers.width('100%'), ArkModifiers.padding({ left: 16 })]}>
              <ArkUI.Checkbox
                name={item.name}
                group="ark_features"
                select={Boolean(selectedMap[item.name])}
                selectedColor="#0a59f7"
                shape={shape}
                onChange={(checked) => {
                  setSelectedMap((prev) => ({ ...prev, [item.name]: checked }));
                }}
              />
              <ArkUI.Text fontSize={14} fontColor="#334155">
                {item.label}
              </ArkUI.Text>
            </ArkUI.Row>
          ))}
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="group status" value={groupEvent.status} />
      <DataRow
        label="已选列表"
        value={groupEvent.name.length > 0 ? groupEvent.name.join(', ') : '无'}
      />
    </ArkUiCaseShell>
  );
}
