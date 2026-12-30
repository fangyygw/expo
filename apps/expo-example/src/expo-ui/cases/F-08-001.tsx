import type { TextInputRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'TextInput 支持多输入类型（normal/password/email/number/phoneNumber）、下划线与清除按钮、onChange/onSubmit/onFocus/onBlur 回调，以及 TextInputRef 全套命令（focus/blur/clear/caretPosition/setSelection/isFocused）。';

const TYPES = ['normal', 'password', 'email', 'number', 'phoneNumber'] as const;

export default function ArkUITextInputCase() {
  const inputRef = useRef<TextInputRef>(null);
  const [text, setText] = useState('ABCDE123');
  const [typeIdx, setTypeIdx] = useState(0);
  const [underline, setUnderline] = useState(false);
  const [focused, setFocused] = useState(false);
  const [lastSubmit, setLastSubmit] = useState('未提交');

  const inputType = TYPES[typeIdx]!;

  return (
    <ArkUiCaseShell
      componentName="TextInput"
      title="TextInput 原生单行输入框与 Ref 命令"
      steps={[
        '在输入框中键入或点击键盘回车，观察 onChange / onSubmit / onFocus / onBlur 状态更新。',
        '依次点击「focus」「选区 (1,4)」「光标到 2」「清空」「blur」，验证 TextInputRef 命令式控制。',
        '切换输入类型（normal / password / email / number / phoneNumber）与下划线样式，确认密码模式带小眼睛图标。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.TextInput === 'function', 'ArkUI.TextInput 未正确导出');
        assertResult(inputRef.current !== null, 'TextInputRef 未挂载');
        const refFocused = inputRef.current.isFocused();
        return `TextInput text="${text}" · type=${inputType} · focused=${String(focused)} (ref=${String(refFocused)}) · submit=${lastSubmit}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`类型: ${inputType}`}
          onPress={() => setTypeIdx((i) => (i + 1) % TYPES.length)}
        />
        <ActionButton
          label={underline ? '切为圆角框' : '切为下划线'}
          onPress={() => setUnderline((u) => !u)}
        />
        <ActionButton label="ref.focus()" onPress={() => inputRef.current?.focus()} />
        <ActionButton label="选区 (1,4)" onPress={() => inputRef.current?.setSelection(1, 4)} />
        <ActionButton label="光标到 2" onPress={() => inputRef.current?.caretPosition(2)} />
        <ActionButton label="ref.clear()" onPress={() => inputRef.current?.clear()} />
        <ActionButton label="ref.blur()" onPress={() => inputRef.current?.blur()} />
        <ActionButton label="重置 ABCDE123" onPress={() => setText('ABCDE123')} />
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
          <ArkUI.TextInput
            ref={inputRef}
            text={text}
            placeholder="请输入测试内容（最多 24 字）"
            type={inputType}
            enterKeyType="done"
            maxLength={24}
            caretColor="#0a59f7"
            showPasswordIcon
            showUnderline={underline}
            cancelButton="input"
            onChange={setText}
            onSubmit={(key, val) => setLastSubmit(`key=${key}, text="${val}"`)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.height(44),
              ArkModifiers.backgroundColor('#ffffff'),
              ArkModifiers.borderRadius(10),
            ]}
          />
          <ArkUI.Text fontSize={12} fontColor="#64748b">
            {`实时字数：${text.length}/24 · 焦点态：${focused ? '已获焦' : '未获焦'}`}
          </ArkUI.Text>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前内容 / 焦点" value={`"${text}" / ${focused ? 'focused' : 'blurred'}`} />
      <DataRow label="最近 onSubmit" value={lastSubmit} />
    </ArkUiCaseShell>
  );
}
