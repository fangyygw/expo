import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Text 支持字号、字重、斜体、对齐、maxLines+ellipsis/marquee 截断、下划线/删除线、大小写转换与长按复制。';

const ALIGNS: Array<'start' | 'center' | 'end' | 'justify'> = ['start', 'center', 'end', 'justify'];
const OVERFLOWS: Array<'ellipsis' | 'clip' | 'marquee'> = ['ellipsis', 'clip', 'marquee'];
const CASES: Array<'normal' | 'upperCase' | 'lowerCase'> = ['normal', 'upperCase', 'lowerCase'];

export default function ArkUITextCase() {
  const [alignIdx, setAlignIdx] = useState(0);
  const [overflowIdx, setOverflowIdx] = useState(0);
  const [caseIdx, setCaseIdx] = useState(0);
  const [italic, setItalic] = useState(false);

  const textAlign = ALIGNS[alignIdx]!;
  const textOverflow = OVERFLOWS[overflowIdx]!;
  const textCase = CASES[caseIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Text"
      title="Text 原生排版文本"
      steps={[
        '依次切换对齐方式、溢出策略（ellipsis / clip / marquee）、大小写转换与斜体。',
        '观察主段落、下划线/删除线装饰文本、字距/行高样本与单行截断/跑马灯文本。',
        '长按最下方支持复制的文本，确认可弹出系统选择复制菜单。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Text === 'function', 'ArkUI.Text 未正确导出');
        return `Text align=${textAlign} · overflow=${textOverflow} · textCase=${textCase} · italic=${String(italic)}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`对齐: ${textAlign}`}
          onPress={() => setAlignIdx((i) => (i + 1) % ALIGNS.length)}
        />
        <ActionButton
          label={`溢出: ${textOverflow}`}
          onPress={() => setOverflowIdx((i) => (i + 1) % OVERFLOWS.length)}
        />
        <ActionButton
          label={`大小写: ${textCase}`}
          onPress={() => setCaseIdx((i) => (i + 1) % CASES.length)}
        />
        <ActionButton
          label={italic ? '取消斜体' : '开启斜体'}
          onPress={() => setItalic((v) => !v)}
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
          <ArkUI.Text
            fontSize={20}
            fontWeight="bold"
            fontStyle={italic ? 'italic' : 'normal'}
            fontColor="#0f172a"
            textAlign={textAlign}
            textCase={textCase}
            modifiers={[ArkModifiers.width('100%')]}>
            HarmonyOS ArkUI Text Heading
          </ArkUI.Text>

          <ArkUI.Text
            fontSize={14}
            fontColor="#334155"
            lineHeight={22}
            letterSpacing={0.5}
            textAlign={textAlign}
            modifiers={[ArkModifiers.width('100%')]}>
            这是一段演示行高（22vp）与字距（0.5vp）的 ArkUI 原生文本，用于核对不同对齐方式与排版细节。
          </ArkUI.Text>

          <ArkUI.Row space={14} modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text
              fontSize={14}
              fontColor="#0a59f7"
              decoration={{ type: 'underline', color: '#0a59f7' }}>
              下划线文本
            </ArkUI.Text>
            <ArkUI.Text
              fontSize={14}
              fontColor="#dc2626"
              decoration={{ type: 'lineThrough', color: '#dc2626' }}>
              删除线原价 ¥99
            </ArkUI.Text>
            <ArkUI.Text
              fontSize={14}
              fontColor="#059669"
              decoration={{ type: 'overline', color: '#059669' }}>
              上划线标记
            </ArkUI.Text>
          </ArkUI.Row>

          <ArkUI.Text
            fontSize={13}
            fontColor="#475569"
            maxLines={1}
            textOverflow={textOverflow}
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding(8),
              ArkModifiers.backgroundColor('#e2e8f0'),
              ArkModifiers.borderRadius(6),
            ]}>
            超长单行截断测试：Expo SDK 57 @expo/ui/ark-ui 原生单树声明式渲染引擎支持 ellipsis / clip / marquee 溢出策略验证
          </ArkUI.Text>

          <ArkUI.Text fontSize={13} fontColor="#1d4ed8" copyOption="inApp">
            长按此处可测试 copyOption=&quot;inApp&quot; 原生文本复制能力
          </ArkUI.Text>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前排版参数" value={`align=${textAlign} · overflow=${textOverflow} · case=${textCase}`} />
    </ArkUiCaseShell>
  );
}
