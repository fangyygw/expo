import type { TextAreaRef } from '@expo/ui/ark-ui';
import { useRef, useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'TextArea 支持多行文本输入、字数上限与 showCounter 计数器、onChange/onFocus/onBlur 回调及 TextAreaRef（focus/blur/clear/setSelection/isFocused）。';

export default function ArkUITextAreaCase() {
  const areaRef = useRef<TextAreaRef>(null);
  const [text, setText] = useState('第一行：ArkUI 原生多行输入框\n第二行：支持字数统计与选区控制');
  const [showCounter, setShowCounter] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <ArkUiCaseShell
      componentName="TextArea"
      title="TextArea 原生多行输入域与 Ref 命令"
      steps={[
        '在多行输入域中输入或换行，观察右下角字数计数器与实时字符数更新。',
        '依次点击「ref.focus()」「选区 (0,6)」「ref.clear()」「ref.blur()」「恢复示例」，验证 TextAreaRef 命令式控制。',
        '切换「显示/隐藏计数器」观察计数器显示变化。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.TextArea === 'function', 'ArkUI.TextArea 未正确导出');
        assertResult(areaRef.current !== null, 'TextAreaRef 未挂载');
        return `TextArea length=${text.length}/120 · showCounter=${String(showCounter)} · focused=${String(focused)} (ref=${String(areaRef.current.isFocused())})`;
      }}>
      <ChipRow>
        <ActionButton label="ref.focus()" onPress={() => areaRef.current?.focus()} />
        <ActionButton label="选区 (0,6)" onPress={() => areaRef.current?.setSelection(0, 6)} />
        <ActionButton label="ref.clear()" onPress={() => areaRef.current?.clear()} />
        <ActionButton label="ref.blur()" onPress={() => areaRef.current?.blur()} />
        <ActionButton
          label={showCounter ? '隐藏计数器' : '显示计数器'}
          onPress={() => setShowCounter((v) => !v)}
        />
        <ActionButton
          label="恢复示例"
          onPress={() => setText('第一行：ArkUI 原生多行输入框\n第二行：支持字数统计与选区控制')}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={8}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.TextArea
            ref={areaRef}
            text={text}
            placeholder="请输入多行反馈意见（最多 120 字）"
            maxLength={120}
            maxLines={5}
            showCounter={showCounter}
            fontSize={15}
            caretColor="#0a59f7"
            onChange={setText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.height(110),
              ArkModifiers.backgroundColor('#ffffff'),
              ArkModifiers.borderRadius(10),
            ]}
          />
          <ArkUI.Text fontSize={12} fontColor="#64748b">
            {`当前字数：${text.length}/120 · 焦点：${focused ? '已获焦' : '未获焦'}`}
          </ArkUI.Text>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="字符数 / 焦点" value={`${text.length} / ${focused ? 'focused' : 'blurred'}`} />
    </ArkUiCaseShell>
  );
}
