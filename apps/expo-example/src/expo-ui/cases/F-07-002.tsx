import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Toggle 三种原生形态（switch / checkbox / button）均支持受控同步、自定义着色与 onChange 回调。';

export default function ArkUIToggleCase() {
  const [sw, setSw] = useState(true);
  const [cb, setCb] = useState(false);
  const [btn, setBtn] = useState(true);
  const [changes, setChanges] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="Toggle"
      title="Toggle 多形态切换控件（Switch / Checkbox / Button）"
      steps={[
        '依次点击 Switch 开关、Checkbox 勾选框和 Button 标签按钮，观察状态实时翻转。',
        '点击「全部反转」验证受控状态从 JS 侧同步到 3 个原生 Toggle。',
        '点击「记录并校验组件状态」确认无异常。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Toggle === 'function', 'ArkUI.Toggle 未正确导出');
        return `Toggle 状态：switch=${String(sw)} · checkbox=${String(cb)} · button=${String(btn)} · 回调次数=${changes}`;
      }}>
      <ChipRow>
        <ActionButton
          label="全部反转"
          onPress={() => {
            setSw((v) => !v);
            setCb((v) => !v);
            setBtn((v) => !v);
          }}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={14}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Row alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text fontSize={14} fontWeight="medium">
              type=&quot;switch&quot;（自定义绿底白点）
            </ArkUI.Text>
            <ArkUI.Blank />
            <ArkUI.Toggle
              type="switch"
              isOn={sw}
              selectedColor="#10b981"
              switchPointColor="#ffffff"
              onChange={(v) => {
                setSw(v);
                setChanges((n) => n + 1);
              }}
            />
          </ArkUI.Row>

          <ArkUI.Divider />

          <ArkUI.Row alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text fontSize={14} fontWeight="medium">
              type=&quot;checkbox&quot;（紫色选中）
            </ArkUI.Text>
            <ArkUI.Blank />
            <ArkUI.Toggle
              type="checkbox"
              isOn={cb}
              selectedColor="#7c3aed"
              onChange={(v) => {
                setCb(v);
                setChanges((n) => n + 1);
              }}
            />
          </ArkUI.Row>

          <ArkUI.Divider />

          <ArkUI.Row alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text fontSize={14} fontWeight="medium">
              type=&quot;button&quot;（带自定义子内容）
            </ArkUI.Text>
            <ArkUI.Blank />
            <ArkUI.Toggle
              type="button"
              isOn={btn}
              selectedColor="#0a59f7"
              onChange={(v) => {
                setBtn(v);
                setChanges((n) => n + 1);
              }}
              modifiers={[ArkModifiers.height(34)]}>
              <ArkUI.Text fontSize={13} fontColor={btn ? '#ffffff' : '#1e293b'}>
                {btn ? '已开启免打扰' : '开启免打扰'}
              </ArkUI.Text>
            </ArkUI.Toggle>
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="Switch / Checkbox / Button" value={`${sw} / ${cb} / ${btn}`} />
      <DataRow label="onChange 触发次数" value={String(changes)} />
    </ArkUiCaseShell>
  );
}
