import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Marquee 支持原生跑马灯滚动、start 启停、fromStart 正反向切换、step 速度调节以及 onStart / onBounce 事件回调。';

export default function ArkUIMarqueeCase() {
  const [running, setRunning] = useState(true);
  const [fromStart, setFromStart] = useState(true);
  const [step, setStep] = useState(8);
  const [startCount, setStartCount] = useState(0);
  const [bounceCount, setBounceCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="Marquee"
      title="Marquee 原生跑马灯（启停 / 速度 / 方向 / 事件）"
      steps={[
        '观察公告栏长文本自动横向平滑滚动，并记录 onStart / onBounce 回调计数。',
        '点击「暂停滚动 / 开始滚动」「切为反向 / 切为正向」与「速度 step=...」，观察跑马灯实时响应。',
        '点击「记录并校验组件状态」，核对跑马灯配置与回调次数。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Marquee === 'function', 'ArkUI.Marquee 未正确导出');
        return `Marquee start=${String(running)} · fromStart=${String(fromStart)} · step=${step} · onStart=${startCount} · onBounce=${bounceCount}`;
      }}>
      <ChipRow>
        <ActionButton
          label={running ? '暂停滚动' : '开始滚动'}
          onPress={() => setRunning((r) => !r)}
        />
        <ActionButton
          label={fromStart ? '切为反向' : '切为正向'}
          onPress={() => setFromStart((f) => !f)}
        />
        <ActionButton
          label={`速度 step=${step}`}
          onPress={() => setStep((s) => (s === 8 ? 14 : s === 14 ? 4 : 8))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Row
          space={10}
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding({ horizontal: 14, vertical: 12 }),
            ArkModifiers.backgroundColor('#eff6ff'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.SymbolGlyph name="bell_fill" fontSize={18} fontColor="#0a59f7" />
          <ArkUI.Marquee
            src="HarmonyOS ArkUI 原生 Marquee 跑马灯组件：支持硬件平滑横向滚动、启停控制、速度调节、正反向切换与循环事件回调。"
            start={running}
            step={step}
            loop={-1}
            fromStart={fromStart}
            fontColor="#1e3a8a"
            fontSize={15}
            fontWeight="medium"
            onStart={() => setStartCount((n) => n + 1)}
            onBounce={() => setBounceCount((n) => n + 1)}
            modifiers={[ArkModifiers.layoutWeight(1)]}
          />
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="状态 / 速度" value={`${running ? '滚动中' : '已暂停'} / step=${step}`} />
      <DataRow label="onStart / onBounce" value={`${startCount} / ${bounceCount}`} />
    </ArkUiCaseShell>
  );
}
