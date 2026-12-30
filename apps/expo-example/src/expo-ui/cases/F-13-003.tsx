import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'ActionSheet 调用鸿蒙系统 showActionSheet 弹出原生列表选择器，支持多选项点击回调 onSelect(id) 与底部取消按钮/外部关闭 onDismiss。';

const SHEET_ITEMS = [
  { id: 'share', title: '分享给联系人' },
  { id: 'save', title: '保存到系统相册' },
  { id: 'copy_link', title: '复制页面链接' },
  { id: 'report', title: '反馈异常问题' },
];

export default function ArkUIActionSheetCase() {
  const [open, setOpen] = useState(false);
  const [lastSelected, setLastSelected] = useState('无');
  const [dismissCount, setDismissCount] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="ActionSheet"
      title="ActionSheet 系统原生列表操作弹窗"
      steps={[
        '点击「弹出 ActionSheet」，观察鸿蒙系统列表弹窗展示标题、说明与 4 个原生列表选项。',
        '任选其中一项（如「复制页面链接」），确认弹窗关闭且「最近选择项」更新为对应 id。',
        '再次打开并点击底部「取消」按钮或外部空白，核对 onDismiss 次数 +1。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.ActionSheet === 'function', 'ArkUI.ActionSheet 未正确导出');
        return `ActionSheet items=${SHEET_ITEMS.length} · lastSelected=${lastSelected} · dismiss=${dismissCount}`;
      }}>
      <ChipRow>
        <ActionButton label="弹出 ActionSheet" onPress={() => setOpen(true)} />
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
              系统 ActionSheet 触发器
            </ArkUI.Text>
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              {`最近选择：${lastSelected}`}
            </ArkUI.Text>
          </ArkUI.Column>
          <ArkUI.Button
            label="选择操作"
            controlSize="small"
            buttonStyle="emphasized"
            onClick={() => setOpen(true)}
          />
          <ArkUI.ActionSheet
            isPresented={open}
            title="更多操作"
            subtitle="HarmonyOS showActionSheet"
            message="请选择要对当前内容执行的系统操作"
            alignment="bottom"
            confirmText="取消"
            autoCancel
            sheets={SHEET_ITEMS}
            onSelect={(id) => setLastSelected(id)}
            onDismiss={() => {
              setOpen(false);
              setDismissCount((n) => n + 1);
            }}
          />
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="最近选择项 / onDismiss" value={`${lastSelected} / ${dismissCount}`} />
    </ArkUiCaseShell>
  );
}
