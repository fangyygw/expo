import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Progress 全部 5 种鸿蒙原生形态（linear / capsule / ring / scaleRing / eclipse）均平滑响应进度值变化与自定义色彩。';

export default function ArkUIProgressCase() {
  const [value, setValue] = useState(65);
  const [smooth, setSmooth] = useState(true);

  return (
    <ArkUiCaseShell
      componentName="Progress"
      title="Progress 原生进度条（全 5 种形态）"
      steps={[
        '观察同页展示的 5 种 Progress 形态：Linear 线性、Capsule 胶囊、Ring 环形、ScaleRing 刻度环、Eclipse 圆形。',
        '点击「0%」「35%」「+15%」「100%」，观察全部 5 种进度条同步平滑推进。',
        '点击「平滑动画: 开/关」切换 enableSmoothEffect 后再次调整进度，核对显示清晰无异常。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Progress === 'function', 'ArkUI.Progress 未正确导出');
        return `Progress 5 种形态同步渲染 · value=${value}/100 · smooth=${String(smooth)}`;
      }}>
      <ChipRow>
        <ActionButton label="0%" onPress={() => setValue(0)} />
        <ActionButton label="35%" onPress={() => setValue(35)} />
        <ActionButton label="+15%" onPress={() => setValue((v) => Math.min(100, v + 15))} />
        <ActionButton label="100%" onPress={() => setValue(100)} />
        <ActionButton
          label={`平滑动画: ${smooth ? '开' : '关'}`}
          onPress={() => setSmooth((s) => !s)}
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
          <ArkUI.Column space={6} modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text fontSize={12} fontColor="#475569">
              {`Linear 线性进度条：${value}%`}
            </ArkUI.Text>
            <ArkUI.Progress
              value={value}
              total={100}
              type="linear"
              color="#0a59f7"
              backgroundColor="#dbeafe"
              strokeWidth={8}
              enableSmoothEffect={smooth}
              modifiers={[ArkModifiers.width('100%')]}
            />
          </ArkUI.Column>

          <ArkUI.Column space={6} modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Text fontSize={12} fontColor="#475569">
              Capsule 胶囊进度条
            </ArkUI.Text>
            <ArkUI.Progress
              value={value}
              total={100}
              type="capsule"
              color="#059669"
              backgroundColor="#d1fae5"
              enableSmoothEffect={smooth}
              modifiers={[ArkModifiers.width('100%'), ArkModifiers.height(22)]}
            />
          </ArkUI.Column>

          <ArkUI.Row justifyContent="spaceEvenly" alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Column space={6} alignItems="center">
              <ArkUI.Progress
                value={value}
                total={100}
                type="ring"
                color="#0a59f7"
                backgroundColor="#e2e8f0"
                strokeWidth={8}
                enableSmoothEffect={smooth}
                modifiers={[ArkModifiers.size({ width: 64, height: 64 })]}
              />
              <ArkUI.Text fontSize={11} fontColor="#475569">
                Ring
              </ArkUI.Text>
            </ArkUI.Column>

            <ArkUI.Column space={6} alignItems="center">
              <ArkUI.Progress
                value={value}
                total={100}
                type="scaleRing"
                color="#7c3aed"
                backgroundColor="#e2e8f0"
                strokeWidth={8}
                scaleCount={20}
                scaleWidth={3}
                enableSmoothEffect={smooth}
                modifiers={[ArkModifiers.size({ width: 64, height: 64 })]}
              />
              <ArkUI.Text fontSize={11} fontColor="#475569">
                ScaleRing
              </ArkUI.Text>
            </ArkUI.Column>

            <ArkUI.Column space={6} alignItems="center">
              <ArkUI.Progress
                value={value}
                total={100}
                type="eclipse"
                color="#ea580c"
                backgroundColor="#ffedd5"
                enableSmoothEffect={smooth}
                modifiers={[ArkModifiers.size({ width: 58, height: 58 })]}
              />
              <ArkUI.Text fontSize={11} fontColor="#475569">
                Eclipse
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="当前进度 / 平滑动效" value={`${value}% / ${smooth ? '开启' : '关闭'}`} />
    </ArkUiCaseShell>
  );
}
