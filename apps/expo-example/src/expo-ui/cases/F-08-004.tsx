import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'LoadingProgress 渲染鸿蒙原生加载菊花动画，支持自定义 color、多尺寸缩放以及 enableLoading 启停控制。';

export default function ArkUILoadingProgressCase() {
  const [loading, setLoading] = useState(true);
  const [accent, setAccent] = useState('#0a59f7');

  return (
    <ArkUiCaseShell
      componentName="LoadingProgress"
      title="LoadingProgress 原生加载指示器"
      steps={[
        '观察 3 个不同尺寸与配色的鸿蒙原生加载动画顺滑旋转。',
        '点击「暂停加载动效 / 恢复加载动效」切换 enableLoading，点击「切换翠绿色 / 切换鸿蒙蓝」观察配色实时变化。',
        '点击「记录并校验组件状态」完成验收。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.LoadingProgress === 'function', 'ArkUI.LoadingProgress 未正确导出');
        return `LoadingProgress enableLoading=${String(loading)} · accent=${accent}`;
      }}>
      <ChipRow>
        <ActionButton
          label={loading ? '暂停加载动效' : '恢复加载动效'}
          onPress={() => setLoading((v) => !v)}
        />
        <ActionButton
          label={accent === '#0a59f7' ? '切换翠绿色' : '切换鸿蒙蓝'}
          onPress={() => setAccent((c) => (c === '#0a59f7' ? '#059669' : '#0a59f7'))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          space={14}
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(16),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Row justifyContent="spaceEvenly" alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
            <ArkUI.Column space={6} alignItems="center">
              <ArkUI.LoadingProgress
                color={accent}
                enableLoading={loading}
                modifiers={[ArkModifiers.size({ width: 28, height: 28 })]}
              />
              <ArkUI.Text fontSize={11} fontColor="#64748b">
                28vp 小号
              </ArkUI.Text>
            </ArkUI.Column>

            <ArkUI.Column space={6} alignItems="center">
              <ArkUI.LoadingProgress
                color={accent}
                enableLoading={loading}
                modifiers={[ArkModifiers.size({ width: 44, height: 44 })]}
              />
              <ArkUI.Text fontSize={11} fontColor="#64748b">
                44vp 标准
              </ArkUI.Text>
            </ArkUI.Column>

            <ArkUI.Column space={6} alignItems="center">
              <ArkUI.LoadingProgress
                color="#dc2626"
                enableLoading={loading}
                modifiers={[ArkModifiers.size({ width: 58, height: 58 })]}
              />
              <ArkUI.Text fontSize={11} fontColor="#64748b">
                58vp 警示色
              </ArkUI.Text>
            </ArkUI.Column>
          </ArkUI.Row>

          <ArkUI.Row
            space={10}
            alignItems="center"
            justifyContent="center"
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding(10),
              ArkModifiers.backgroundColor('#ffffff'),
              ArkModifiers.borderRadius(8),
            ]}>
            <ArkUI.LoadingProgress
              color={accent}
              enableLoading={loading}
              modifiers={[ArkModifiers.size({ width: 22, height: 22 })]}
            />
            <ArkUI.Text fontSize={13} fontColor="#334155">
              {loading ? '正在同步云端数据...' : '加载动画已暂停'}
            </ArkUI.Text>
          </ArkUI.Row>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="enableLoading / 颜色" value={`${String(loading)} / ${accent}`} />
    </ArkUiCaseShell>
  );
}
