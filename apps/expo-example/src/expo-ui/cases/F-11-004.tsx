import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'DataPanel 支持环形（circle）与线形（line）多段数据占比渲染、自定义分片配色、底轨色与 closeEffect 光晕开关。';

const DATASETS = [
  { label: '存储占比 [35, 25, 20, 10]', values: [35, 25, 20, 10] },
  { label: '内存占比 [50, 20, 15]', values: [50, 20, 15] },
  { label: '低负载 [18, 12, 8]', values: [18, 12, 8] },
];

export default function ArkUIDataPanelCase() {
  const [panelType, setPanelType] = useState<'circle' | 'line'>('circle');
  const [dataIdx, setDataIdx] = useState(0);
  const [closeEffect, setCloseEffect] = useState(false);

  const current = DATASETS[dataIdx]!;

  return (
    <ArkUiCaseShell
      componentName="DataPanel"
      title="DataPanel 原生数据占比面板（环形 / 线形）"
      steps={[
        '点击「切为 line 线形 / 切为 circle 环形」在环形占比与条形占比间切换。',
        '点击「切换数据集」观察各色分段比例平滑重绘；点击「关闭光晕特效 / 开启光晕特效」对比视觉效果。',
        '点击「记录并校验组件状态」，核对 DataPanel 参数正确。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.DataPanel === 'function', 'ArkUI.DataPanel 未正确导出');
        return `DataPanel type=${panelType} · values=[${current.values.join(',')}] · closeEffect=${String(closeEffect)}`;
      }}>
      <ChipRow>
        <ActionButton
          label={panelType === 'circle' ? '切为 line 线形' : '切为 circle 环形'}
          onPress={() => setPanelType((t) => (t === 'circle' ? 'line' : 'circle'))}
        />
        <ActionButton
          label="切换数据集"
          onPress={() => setDataIdx((i) => (i + 1) % DATASETS.length)}
        />
        <ActionButton
          label={closeEffect ? '开启光晕特效' : '关闭光晕特效'}
          onPress={() => setCloseEffect((v) => !v)}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={12}
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(18),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.DataPanel
            values={current.values}
            max={100}
            type={panelType}
            closeEffect={closeEffect}
            valueColors={['#0a59f7', '#0f766e', '#f59e0b', '#ec4899']}
            trackBackgroundColor="#e2e8f0"
            strokeWidth={22}
            modifiers={[
              panelType === 'circle'
                ? ArkModifiers.size({ width: 168, height: 168 })
                : ArkModifiers.size({ width: '100%', height: 24 }),
            ]}
          />
          <ArkUI.Text fontSize={13} fontColor="#475569">
            {`${current.label} · 总占用 ${current.values.reduce((a, b) => a + b, 0)}%`}
          </ArkUI.Text>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前形态 / 数据" value={`${panelType} / [${current.values.join(', ')}]`} />
    </ArkUiCaseShell>
  );
}
