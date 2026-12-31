import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'SymbolGlyph 正确渲染系统符号，支持 fontSize、fontWeight、单色/多色/层次渲染策略（renderingStrategy）与动效策略（effectStrategy）。';

const SYMBOLS = [
  { name: 'ohos_wifi', label: 'Wi-Fi' },
  { name: 'star_fill', label: '收藏' },
  { name: 'heart_fill', label: '喜欢' },
  { name: 'bell_fill', label: '通知' },
  { name: 'gearshape', label: '设置' },
  { name: 'magnifyingglass', label: '搜索' },
];

const STRATEGIES: Array<'single' | 'multipleColor' | 'multipleOpacity'> = [
  'single',
  'multipleColor',
  'multipleOpacity',
];
const EFFECTS: Array<'none' | 'scale' | 'hierarchical'> = ['none', 'scale', 'hierarchical'];

export default function ArkUISymbolGlyphCase() {
  const [size, setSize] = useState(24);
  const [strategyIdx, setStrategyIdx] = useState(1);
  const [effectIdx, setEffectIdx] = useState(0);
  const [bold, setBold] = useState(false);

  const strategy = STRATEGIES[strategyIdx]!;
  const effect = EFFECTS[effectIdx]!;

  return (
    <ArkUiCaseShell
      componentName="SymbolGlyph"
      title="SymbolGlyph 鸿蒙系统图标"
      steps={[
        '观察 6 个 HarmonyOS 系统符号清晰渲染，无缺失方块。',
        '依次点击「尺寸」「策略」「动效」「加粗字重 / 常规字重」按钮，切换字号（24 / 32 / 40）、渲染策略（single / multipleColor / multipleOpacity）、动效与粗细。',
        '点击「记录并校验组件状态」确认图标显示正常。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.SymbolGlyph === 'function', 'ArkUI.SymbolGlyph 未正确导出');
        return `SymbolGlyph 样本=${SYMBOLS.length} 个 · fontSize=${size} · strategy=${strategy} · effect=${effect}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`尺寸: ${size}vp`}
          onPress={() => setSize((s) => (s === 24 ? 32 : s === 32 ? 40 : 24))}
        />
        <ActionButton
          label={`策略: ${strategy}`}
          onPress={() => setStrategyIdx((i) => (i + 1) % STRATEGIES.length)}
        />
        <ActionButton
          label={`动效: ${effect}`}
          onPress={() => setEffectIdx((i) => (i + 1) % EFFECTS.length)}
        />
        <ActionButton label={bold ? '常规字重' : '加粗字重'} onPress={() => setBold((b) => !b)} />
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
          <ArkUI.Row justifyContent="spaceEvenly" modifiers={[ArkModifiers.width('100%')]}>
            {SYMBOLS.slice(0, 3).map((item) => (
              <ArkUI.Column key={item.name} space={6} alignItems="center">
                <ArkUI.SymbolGlyph
                  name={item.name}
                  fontSize={size}
                  fontWeight={bold ? 'bold' : 'regular'}
                  fontColor={
                    strategy === 'multipleColor' ? ['#0a59f7', '#f59e0b', '#10b981'] : '#0a59f7'
                  }
                  renderingStrategy={strategy}
                  effectStrategy={effect}
                />
                <ArkUI.Text fontSize={12} fontColor="#475569">
                  {item.label}
                </ArkUI.Text>
              </ArkUI.Column>
            ))}
          </ArkUI.Row>

          <ArkUI.Row justifyContent="spaceEvenly" modifiers={[ArkModifiers.width('100%')]}>
            {SYMBOLS.slice(3).map((item) => (
              <ArkUI.Column key={item.name} space={6} alignItems="center">
                <ArkUI.SymbolGlyph
                  name={item.name}
                  fontSize={size}
                  fontWeight={bold ? 'bold' : 'regular'}
                  fontColor={
                    strategy === 'multipleColor' ? ['#dc2626', '#7c3aed', '#0ea5e9'] : '#dc2626'
                  }
                  renderingStrategy={strategy}
                  effectStrategy={effect}
                />
                <ArkUI.Text fontSize={12} fontColor="#475569">
                  {item.label}
                </ArkUI.Text>
              </ArkUI.Column>
            ))}
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="策略 / 动效 / 尺寸" value={`${strategy} / ${effect} / ${size}vp`} />
    </ArkUiCaseShell>
  );
}
