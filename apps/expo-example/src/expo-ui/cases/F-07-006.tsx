import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Select 弹出鸿蒙原生下拉菜单，支持箭头位置（end/start）、选中项高亮着色、外部受控切换与 onSelect(index, value) 回调。';

const CITIES = ['北京', '上海', '深圳', '杭州', '南京'];

export default function ArkUISelectCase() {
  const [selected, setSelected] = useState(1);
  const [arrowStart, setArrowStart] = useState(false);
  const [lastEvent, setLastEvent] = useState('尚未选择');

  return (
    <ArkUiCaseShell
      componentName="Select"
      title="Select 原生下拉选择器"
      steps={[
        '点击下方 Select 下拉框，在弹出的系统菜单中任选一个城市，核对标题与回调读数同步。',
        '点击「箭头放左侧 (start) / 箭头放右侧 (end)」与「受控选中南京」，验证样式与状态同步更新。',
        '点击「记录并校验组件状态」完成验收。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Select === 'function', 'ArkUI.Select 未正确导出');
        return `Select 当前=${CITIES[selected]}(index=${selected}) · arrow=${arrowStart ? 'start' : 'end'} · last=${lastEvent}`;
      }}>
      <ChipRow>
        <ActionButton
          label={arrowStart ? '箭头放右侧 (end)' : '箭头放左侧 (start)'}
          onPress={() => setArrowStart((a) => !a)}
        />
        <ActionButton label="受控选中南京" onPress={() => setSelected(4)} />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Row
          space={12}
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Text fontSize={14} fontWeight="medium">
            目标城市
          </ArkUI.Text>
          <ArkUI.Blank />
          <ArkUI.Select
            options={CITIES}
            selected={selected}
            value={CITIES[selected]}
            space={10}
            arrowPosition={arrowStart ? 'start' : 'end'}
            selectedOptionBgColor="#dbeafe"
            selectedOptionFontColor="#0a59f7"
            onSelect={(index, value) => {
              setSelected(index);
              setLastEvent(`#${index} ${value}`);
            }}
          />
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="当前选中城市" value={`${CITIES[selected]} (index=${selected})`} />
      <DataRow label="最近 onSelect 回调" value={lastEvent} />
    </ArkUiCaseShell>
  );
}
