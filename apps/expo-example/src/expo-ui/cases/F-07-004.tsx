import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Slider 支持 outSet/inSet/none 风格、步进刻度 showSteps、气泡提示 showTips、reverse 反向、纵向方向与 onChange(value, mode) 实时回显。';

const STYLES: Array<'outSet' | 'inSet' | 'none'> = ['outSet', 'inSet', 'none'];

export default function ArkUISliderCase() {
  const [value, setValue] = useState(40);
  const [vValue, setVValue] = useState(60);
  const [mode, setMode] = useState('idle');
  const [styleIdx, setStyleIdx] = useState(0);
  const [showSteps, setShowSteps] = useState(true);
  const [reverse, setReverse] = useState(false);

  const sliderStyle = STYLES[styleIdx]!;

  return (
    <ArkUiCaseShell
      componentName="Slider"
      title="Slider 原生滑块（三风格 / 步进刻度 / 气泡 / 纵向）"
      steps={[
        '拖动上方横向滑块，观察气泡提示、当前值与 onChange mode（begin/moving/end/click）变化。',
        '切换风格（outSet / inSet / none）、刻度显示和反向模式。',
        '拖动右侧纵向滑块，确认垂直方向同步更新。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Slider === 'function', 'ArkUI.Slider 未正确导出');
        return `Slider 横向=${Math.round(value)} · 纵向=${Math.round(vValue)} · style=${sliderStyle} · lastMode=${mode}`;
      }}>
      <ChipRow>
        <ActionButton
          label={`风格: ${sliderStyle}`}
          onPress={() => setStyleIdx((i) => (i + 1) % STYLES.length)}
        />
        <ActionButton
          label={`刻度: ${showSteps ? '显' : '隐'}`}
          onPress={() => setShowSteps((s) => !s)}
        />
        <ActionButton
          label={`反向: ${reverse ? '开' : '关'}`}
          onPress={() => setReverse((r) => !r)}
        />
        <ActionButton label="设为 80" onPress={() => setValue(80)} />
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
          <ArkUI.Text fontSize={13} fontColor="#475569">
            {`横向滑块（${sliderStyle}，0~100，step=10）：${Math.round(value)}`}
          </ArkUI.Text>
          <ArkUI.Slider
            value={value}
            min={0}
            max={100}
            step={10}
            style={sliderStyle}
            showSteps={showSteps}
            showTips
            reverse={reverse}
            selectedColor="#0a59f7"
            trackColor="#cbd5e1"
            blockColor="#ffffff"
            trackThickness={sliderStyle === 'inSet' ? 16 : 6}
            onChange={(val, m) => {
              setValue(val);
              setMode(m);
            }}
            modifiers={[ArkModifiers.width('100%')]}
          />

          <ArkUI.Row space={16} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Column space={4} modifiers={[ArkModifiers.layoutWeight(1)]}>
              <ArkUI.Text fontSize={13} fontWeight="medium">
                纵向 Slider 演示
              </ArkUI.Text>
              <ArkUI.Text fontSize={12} fontColor="#64748b">
                {`当前纵向数值：${Math.round(vValue)}%`}
              </ArkUI.Text>
            </ArkUI.Column>
            <ArkUI.Slider
              value={vValue}
              min={0}
              max={100}
              step={5}
              direction="vertical"
              selectedColor="#10b981"
              trackColor="#d1fae5"
              onChange={(val, m) => {
                setVValue(val);
                setMode(`v:${m}`);
              }}
              modifiers={[ArkModifiers.height(100)]}
            />
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="横向 / 纵向数值" value={`${Math.round(value)} / ${Math.round(vValue)}`} />
      <DataRow label="最近事件 mode" value={mode} />
    </ArkUiCaseShell>
  );
}
