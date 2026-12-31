import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Gauge 支持多段颜色渐变环、单色模式、自定义起止角度、线宽以及内部居中文本子节点联动更新。';

export default function ArkUIGaugeCase() {
  const [value, setValue] = useState(72);
  const [multiColor, setMultiColor] = useState(true);
  const [wideArc, setWideArc] = useState(true);

  return (
    <ArkUiCaseShell
      componentName="Gauge"
      title="Gauge 原生数据量规表盘（多段色带 / 角度 / 中心子节点）"
      steps={[
        '点击「-15」「+15」调节表盘数值，观察指针指示位置与中心读数同步更新。',
        '点击「切为单色 / 切为多段色带」与「切为半圆表盘 / 切为 270° 表盘」，观察表盘外观变化。',
        '点击「记录并校验组件状态」，核对表盘数值与渲染状态。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Gauge === 'function', 'ArkUI.Gauge 未正确导出');
        return `Gauge value=${value}/100 · multiColor=${String(multiColor)} · arc=${wideArc ? '210→150' : '270→90'}`;
      }}>
      <ChipRow>
        <ActionButton label="-15" onPress={() => setValue((v) => Math.max(0, v - 15))} />
        <ActionButton label="+15" onPress={() => setValue((v) => Math.min(100, v + 15))} />
        <ActionButton
          label={multiColor ? '切为单色' : '切为多段色带'}
          onPress={() => setMultiColor((m) => !m)}
        />
        <ActionButton
          label={wideArc ? '切为半圆表盘' : '切为 270° 表盘'}
          onPress={() => setWideArc((w) => !w)}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(16),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Gauge
            value={value}
            min={0}
            max={100}
            startAngle={wideArc ? 210 : 270}
            endAngle={wideArc ? 150 : 90}
            strokeWidth={18}
            colors={
              multiColor
                ? [
                    { color: '#22c55e', weight: 1 },
                    { color: '#eab308', weight: 1 },
                    { color: '#ef4444', weight: 1 },
                  ]
                : '#0a59f7'
            }
            modifiers={[ArkModifiers.size({ width: 170, height: 170 })]}>
            <ArkUI.Column
              alignItems="center"
              justifyContent="center"
              modifiers={[ArkModifiers.width('100%'), ArkModifiers.height('100%')]}>
              <ArkUI.Text fontSize={32} fontWeight="bold" fontColor="#182431">
                {`${value}`}
              </ArkUI.Text>
              <ArkUI.Text fontSize={12} fontColor="#64748b">
                综合评分
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.Gauge>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前读数 / 配色" value={`${value}% / ${multiColor ? '三段渐变' : '单色'}`} />
    </ArkUiCaseShell>
  );
}
