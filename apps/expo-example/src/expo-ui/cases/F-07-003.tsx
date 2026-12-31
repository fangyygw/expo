import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Checkbox 支持 circle/roundedSquare 形状、selectedColor/unselectedColor、自定义 mark 勾号样式及多选联动。';

export default function ArkUICheckboxCase() {
  const [items, setItems] = useState([true, false, true]);
  const [square, setSquare] = useState(false);

  const toggleAt = (idx: number, next: boolean) => {
    setItems((prev) => prev.map((v, i) => (i === idx ? next : v)));
  };
  const checkedCount = items.filter(Boolean).length;

  return (
    <ArkUiCaseShell
      componentName="Checkbox"
      title="Checkbox 复选框（圆角 / 自定义勾号 / 全选联动）"
      steps={[
        '点击各复选框切换选中状态，观察已选计数实时更新。',
        '点击「切为圆角方形 / 切为圆形」观察 CheckBoxShape 变化，点击「一键全选 / 全部取消」验证受控同步。',
        '点击「记录并校验组件状态」完成验收。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Checkbox === 'function', 'ArkUI.Checkbox 未正确导出');
        return `Checkbox 已选=${checkedCount}/3 · shape=${square ? 'roundedSquare' : 'circle'}`;
      }}>
      <ChipRow>
        <ActionButton
          label={square ? '切为圆形' : '切为圆角方形'}
          onPress={() => setSquare((s) => !s)}
        />
        <ActionButton
          label={checkedCount === 3 ? '全部取消' : '一键全选'}
          onPress={() => setItems(checkedCount === 3 ? [false, false, false] : [true, true, true])}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={12}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          {[
            { label: '协议一 · 蓝色默认勾号', color: '#0a59f7', mark: undefined },
            {
              label: '协议二 · 绿色加粗白勾',
              color: '#059669',
              mark: { strokeColor: '#ffffff', size: 16, strokeWidth: 3 },
            },
            {
              label: '协议三 · 橙色高亮勾号',
              color: '#ea580c',
              mark: { strokeColor: '#fef08a', size: 15, strokeWidth: 2.5 },
            },
          ].map((cfg, idx) => (
            <ArkUI.Row key={cfg.label} space={10} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
              <ArkUI.Checkbox
                name={`cb_${idx}`}
                group="demo_group"
                select={items[idx]!}
                shape={square ? 'roundedSquare' : 'circle'}
                selectedColor={cfg.color}
                unselectedColor="#94a3b8"
                mark={cfg.mark}
                onChange={(v) => toggleAt(idx, v)}
              />
              <ArkUI.Text fontSize={14}>{cfg.label}</ArkUI.Text>
              <ArkUI.Blank />
              <ArkUI.Text fontSize={12} fontColor={items[idx] ? cfg.color : '#94a3b8'}>
                {items[idx] ? '已勾选' : '未勾选'}
              </ArkUI.Text>
            </ArkUI.Row>
          ))}
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="已勾选数量 / 形状" value={`${checkedCount} / 3 · ${square ? 'roundedSquare' : 'circle'}`} />
    </ArkUiCaseShell>
  );
}
