import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'CustomDialog 通过原生 CustomDialogController 弹出自定义 ArkUI 子树弹窗，支持内部实时状态交互、圆角/宽度/对齐配置及编程/外部关闭 onDismiss。';

export default function ArkUICustomDialogCase() {
  const [open, setOpen] = useState(false);
  const [alignment, setAlignment] = useState<'center' | 'bottom'>('center');
  const [dialogScore, setDialogScore] = useState(4);
  const [notifyOn, setNotifyOn] = useState(true);
  const [confirmCount, setConfirmCount] = useState(0);
  const [dismissCount, setDismissCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="CustomDialog"
      title="CustomDialog 原生自定义内容弹窗"
      steps={[
        '点击「打开自定义弹窗」，观察圆角原生 CustomDialog 弹出并渲染内部 ArkUI 组件树（图标、评分、开关、双按钮）。',
        '在弹窗内滑动 Rating 或切换 Toggle，确认弹窗内 ArkUI 节点实时响应式更新。',
        '点击弹窗内「提交并关闭」或外部蒙层，核对提交计数与 onDismiss 计数更新。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.CustomDialog === 'function', 'ArkUI.CustomDialog 未正确导出');
        return `CustomDialog alignment=${alignment} · score=${dialogScore} · notify=${String(notifyOn)} · confirms=${confirmCount} · dismiss=${dismissCount}`;
      }}>
      <ChipRow>
        <ActionButton label="打开自定义弹窗" onPress={() => setOpen(true)} />
        <ActionButton
          label={`位置: ${alignment}`}
          onPress={() => setAlignment((a) => (a === 'center' ? 'bottom' : 'center'))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Row
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(14),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Column space={2} modifiers={[ArkModifiers.layoutWeight(1)]}>
            <ArkUI.Text fontSize={14} fontWeight="bold" fontColor="#182431">
              原生 CustomDialog
            </ArkUI.Text>
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              {`弹窗评分：${dialogScore} 星 · 提醒：${notifyOn ? '开' : '关'}`}
            </ArkUI.Text>
          </ArkUI.Column>
          <ArkUI.Button
            label="打开弹窗"
            controlSize="small"
            buttonStyle="emphasized"
            onClick={() => setOpen(true)}
          />
          <ArkUI.CustomDialog
            isPresented={open}
            autoCancel
            alignment={alignment}
            cornerRadius={22}
            backgroundColor="#ffffff"
            width="88%"
            onDismiss={() => {
              setOpen(false);
              setDismissCount((n) => n + 1);
            }}>
            <ArkUI.Column space={12} modifiers={[ArkModifiers.width('100%'), ArkModifiers.padding(20)]}>
              <ArkUI.Row space={8} alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
                <ArkUI.SymbolGlyph name="star_fill" fontSize={22} fontColor="#f59e0b" />
                <ArkUI.Text fontSize={17} fontWeight="bold" fontColor="#182431">
                  体验满意度评价
                </ArkUI.Text>
              </ArkUI.Row>
              <ArkUI.Text fontSize={13} fontColor="#475569">
                此弹窗内容完全由 @expo/ui/ark-ui 原生组件树渲染，支持响应式状态同步：
              </ArkUI.Text>
              <ArkUI.Rating
                rating={dialogScore}
                stars={5}
                stepSize={0.5}
                onChange={setDialogScore}
                modifiers={[ArkModifiers.size({ width: 200, height: 36 })]}
              />
              <ArkUI.Row alignItems="center" modifiers={[ArkModifiers.width('100%')]}>
                <ArkUI.Text fontSize={13} fontColor="#334155" modifiers={[ArkModifiers.layoutWeight(1)]}>
                  {`当前评分 ${dialogScore.toFixed(1)} 星 · 接收更新通知`}
                </ArkUI.Text>
                <ArkUI.Toggle type="switch" isOn={notifyOn} onChange={setNotifyOn} />
              </ArkUI.Row>
              <ArkUI.Row space={10} modifiers={[ArkModifiers.width('100%')]}>
                <ArkUI.Button
                  label="取消"
                  buttonStyle="normal"
                  onClick={() => setOpen(false)}
                  modifiers={[ArkModifiers.layoutWeight(1)]}
                />
                <ArkUI.Button
                  label="提交并关闭"
                  buttonStyle="emphasized"
                  onClick={() => {
                    setConfirmCount((n) => n + 1);
                    setOpen(false);
                  }}
                  modifiers={[ArkModifiers.layoutWeight(1)]}
                />
              </ArkUI.Row>
            </ArkUI.Column>
          </ArkUI.CustomDialog>
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="弹窗内状态" value={`评分=${dialogScore.toFixed(1)} · 提醒=${notifyOn ? '开' : '关'}`} />
      <DataRow label="提交次数 / onDismiss" value={`${confirmCount} / ${dismissCount}`} />
    </ArkUiCaseShell>
  );
}
