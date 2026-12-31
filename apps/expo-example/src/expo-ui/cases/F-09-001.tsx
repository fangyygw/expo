import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Sheet 通过原生 bindSheet 弹出半模态页，支持多档 detents（medium/large/fitContent）、标题栏、拖动条、内部 ArkUI 交互与关闭 onDismiss 回调。';

export default function ArkUISheetCase() {
  const [open, setOpen] = useState(false);
  const [detentMode, setDetentMode] = useState<'multi' | 'fit'>('multi');
  const [sheetTaps, setSheetTaps] = useState(0);
  const [appearCount, setAppearCount] = useState(0);
  const [dismissCount, setDismissCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="Sheet"
      title="Sheet 原生半模态弹窗（bindSheet）"
      steps={[
        '点击「打开原生 Sheet」，观察系统底部半模态页带标题、副标题、关闭按钮与拖动条弹出。',
        '在弹层内点击「弹层内计数 +1 (...)」，并上下拖动半模态页在 medium / large 档位间切换。',
        '下拉或点右上角关闭 Sheet，确认「onDismiss 计数」+1；可点击「切为 fitContent」后再测一次。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Sheet === 'function', 'ArkUI.Sheet 未正确导出');
        return `Sheet isPresented=${String(open)} · mode=${detentMode} · onAppear=${appearCount} · onDismiss=${dismissCount} · 弹层内点击=${sheetTaps}`;
      }}>
      <ChipRow>
        <ActionButton label="打开原生 Sheet" onPress={() => setOpen(true)} />
        <ActionButton
          label={detentMode === 'multi' ? '切为 fitContent' : '切为 medium/large'}
          onPress={() => setDetentMode((m) => (m === 'multi' ? 'fit' : 'multi'))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Sheet
          isPresented={open}
          title="ArkUI 原生半模态"
          subtitle={detentMode === 'multi' ? '支持 medium / large 两档拖动' : '按内容高度自适应'}
          detents={detentMode === 'multi' ? ['medium', 'large'] : ['fitContent']}
          dragBar
          showClose
          backgroundColor="#ffffff"
          onAppear={() => setAppearCount((n) => n + 1)}
          onDismiss={() => {
            setOpen(false);
            setDismissCount((n) => n + 1);
          }}
          content={
            <ArkUI.Column space={12} modifiers={[ArkModifiers.width('100%'), ArkModifiers.padding(16)]}>
              <ArkUI.Text fontSize={14} fontColor="#334155">
                这是直接渲染在鸿蒙原生 bindSheet 内的 ArkUI 组件树，无需套 RN Modal。
              </ArkUI.Text>
              <ArkUI.Row space={10} modifiers={[ArkModifiers.width('100%')]}>
                <ArkUI.Button
                  label={`弹层内计数 +1 (${sheetTaps})`}
                  buttonStyle="emphasized"
                  onClick={() => setSheetTaps((n) => n + 1)}
                  modifiers={[ArkModifiers.layoutWeight(1)]}
                />
                <ArkUI.Button
                  label="编程关闭"
                  buttonStyle="normal"
                  onClick={() => setOpen(false)}
                />
              </ArkUI.Row>
              <ArkUI.Divider />
              <ArkUI.Text fontSize={12} fontColor="#64748b">
                提示：下拉手势、点蒙层或右上角关闭按钮均会触发 onDismiss 回调。
              </ArkUI.Text>
            </ArkUI.Column>
          }>
          <ArkUI.Row
            alignItems="center"
            modifiers={[
              ArkModifiers.width('100%'),
              ArkModifiers.padding(14),
              ArkModifiers.backgroundColor('#f8fafc'),
              ArkModifiers.borderRadius(12),
            ]}>
            <ArkUI.Column space={2} modifiers={[ArkModifiers.layoutWeight(1)]}>
              <ArkUI.Text fontSize={14} fontWeight="bold">
                Sheet 锚点容器
              </ArkUI.Text>
              <ArkUI.Text fontSize={12} fontColor="#64748b">
                {`当前挡位模式：${detentMode === 'multi' ? 'medium / large' : 'fitContent'}`}
              </ArkUI.Text>
            </ArkUI.Column>
            <ArkUI.Button label="打开" controlSize="small" onClick={() => setOpen(true)} />
          </ArkUI.Row>
        </ArkUI.Sheet>
      </ArkUI.Host>

      <DataRow label="onAppear / onDismiss" value={`${appearCount} / ${dismissCount}`} />
      <DataRow label="弹层内按钮点击" value={String(sheetTaps)} />
    </ArkUiCaseShell>
  );
}
