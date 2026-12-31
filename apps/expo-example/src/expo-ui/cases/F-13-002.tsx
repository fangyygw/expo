import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'AlertDialog 调用鸿蒙系统 showAlertDialog，支持双按钮/单确认按钮、副标题、红色危险按钮、center/bottom 对齐及 onAction / onDismiss 回调。';

export default function ArkUIAlertDialogCase() {
  const [open, setOpen] = useState(false);
  const [singleBtn, setSingleBtn] = useState(false);
  const [alignment, setAlignment] = useState<'center' | 'bottom'>('center');
  const [lastAction, setLastAction] = useState('无');
  const [dismissCount, setDismissCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="AlertDialog"
      title="AlertDialog 系统原生警告弹窗"
      steps={[
        '点击「打开双按钮弹窗」，观察鸿蒙系统原生警告对话框弹出，包含标题、副标题、说明文与「取消 / 立即清理」按钮。',
        '点击任意按钮或点外部蒙层关闭，确认「最近操作」与「onDismiss 次数」同步更新。',
        '点击「切为单确认按钮」或「对齐: center/bottom」后再次打开验证样式切换。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.AlertDialog === 'function', 'ArkUI.AlertDialog 未正确导出');
        return `AlertDialog mode=${singleBtn ? 'confirm' : 'twoButtons'} · alignment=${alignment} · lastAction=${lastAction} · dismiss=${dismissCount}`;
      }}>
      <ChipRow>
        <ActionButton
          label={singleBtn ? '打开单按钮弹窗' : '打开双按钮弹窗'}
          onPress={() => setOpen(true)}
        />
        <ActionButton
          label={singleBtn ? '切为双按钮' : '切为单确认按钮'}
          onPress={() => setSingleBtn((v) => !v)}
        />
        <ActionButton
          label={`对齐: ${alignment}`}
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
              系统 AlertDialog 触发器
            </ArkUI.Text>
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              {`当前模式：${singleBtn ? '单按钮' : '双按钮'} · 对齐：${alignment}`}
            </ArkUI.Text>
          </ArkUI.Column>
          <ArkUI.Button
            label="弹出警告框"
            controlSize="small"
            buttonStyle="emphasized"
            onClick={() => setOpen(true)}
          />
          <ArkUI.AlertDialog
            isPresented={open}
            title="确认清理本地缓存？"
            subtitle="HarmonyOS 系统 AlertDialog"
            message="清理后将释放 128 MB 临时缓存文件，已保存的个人数据不受影响。"
            autoCancel
            alignment={alignment}
            confirmButton={
              singleBtn
                ? { value: '知道了', actionId: 'ack', fontColor: '#0a59f7' }
                : undefined
            }
            primaryButton={
              singleBtn
                ? undefined
                : { value: '取消', actionId: 'cancel', fontColor: '#64748b' }
            }
            secondaryButton={
              singleBtn
                ? undefined
                : { value: '立即清理', actionId: 'confirm_clean', fontColor: '#dc2626' }
            }
            onAction={(id) => setLastAction(id)}
            onDismiss={() => {
              setOpen(false);
              setDismissCount((n) => n + 1);
            }}
          />
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="最近操作 / onDismiss" value={`${lastAction} / ${dismissCount}`} />
    </ArkUiCaseShell>
  );
}
