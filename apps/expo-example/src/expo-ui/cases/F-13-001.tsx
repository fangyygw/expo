import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Popup 通过原生 bindPopup 在锚点附近弹出气泡，支持标准文本按钮气泡与自定义 ArkUI 内容气泡、箭头方位、主次按钮 onAction 及 onStateChange 关闭同步。';

export default function ArkUIPopupCase() {
  const [open, setOpen] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [placement, setPlacement] = useState<'bottom' | 'top'>('bottom');
  const [lastAction, setLastAction] = useState('无');
  const [visibleHistory, setVisibleHistory] = useState(0);

  return (
    <ArkUiCaseShell
      componentName="Popup"
      title="Popup 原生气泡弹窗（标准消息 / 自定义内容）"
      steps={[
        '点击「打开气泡」或锚点按钮，观察带小箭头的原生气泡在锚点下方/上方弹出。',
        '点击气泡内的「我知道了 / 取消」或点击外部区域关闭，核对 onAction 与状态回调。',
        '切换为「自定义内容模式」再次打开，验证气泡内渲染自定义 ArkUI 图标、文字与按钮树。',
      ]}
      expected={expected}
      onVerify={() => {
        assertResult(typeof ArkUI.Popup === 'function', 'ArkUI.Popup 未正确导出');
        return `Popup open=${String(open)} · mode=${customMode ? 'custom' : 'standard'} · placement=${placement} · lastAction=${lastAction} · stateChanges=${visibleHistory}`;
      }}>
      <ChipRow>
        <ActionButton label={open ? '关闭气泡' : '打开气泡'} onPress={() => setOpen((v) => !v)} />
        <ActionButton
          label={customMode ? '切为标准气泡' : '切为自定义内容'}
          onPress={() => {
            setOpen(false);
            setCustomMode((m) => !m);
          }}
        />
        <ActionButton
          label={`位置: ${placement}`}
          onPress={() => setPlacement((p) => (p === 'bottom' ? 'top' : 'bottom'))}
        />
      </ChipRow>

      <ArkUI.Host matchContents={{ vertical: true }}>
        <ArkUI.Column
          alignItems="center"
          modifiers={[
            ArkModifiers.width('100%'),
            ArkModifiers.padding(20),
            ArkModifiers.backgroundColor('#f8fafc'),
            ArkModifiers.borderRadius(12),
          ]}>
          <ArkUI.Popup
            isOpen={open}
            placement={placement}
            enableArrow
            mask={false}
            autoCancel
            radius={14}
            message="这是原生 ArkUI bindPopup 提示气泡，支持主次操作按钮。"
            primaryButton={{
              value: '我知道了',
              actionId: 'ack',
              onClick: () => setOpen(false),
            }}
            secondaryButton={{
              value: '稍后',
              actionId: 'later',
              onClick: () => setOpen(false),
            }}
            content={
              customMode ? (
                <ArkUI.Column space={8} modifiers={[ArkModifiers.width(210)]}>
                  <ArkUI.Row space={6} alignItems="center">
                    <ArkUI.SymbolGlyph name="info_circle_fill" fontSize={18} fontColor="#0a59f7" />
                    <ArkUI.Text fontSize={14} fontWeight="bold" fontColor="#182431">
                      自定义气泡卡片
                    </ArkUI.Text>
                  </ArkUI.Row>
                  <ArkUI.Text fontSize={12} fontColor="#475569">
                    可自由组合任意 ArkUI 节点作为气泡弹窗主体。
                  </ArkUI.Text>
                  <ArkUI.Button
                    label="关闭自定义气泡"
                    controlSize="small"
                    buttonStyle="emphasized"
                    onClick={() => {
                      setLastAction('custom_close');
                      setOpen(false);
                    }}
                  />
                </ArkUI.Column>
              ) : undefined
            }
            onAction={(id) => setLastAction(id)}
            onStateChange={(vis) => {
              setVisibleHistory((n) => n + 1);
              setOpen(vis);
            }}>
            <ArkUI.Button
              label={open ? '点击关闭气泡' : '点击弹出气泡'}
              buttonStyle="emphasized"
              onClick={() => setOpen((v) => !v)}
            />
          </ArkUI.Popup>
        </ArkUI.Column>
      </ArkUI.Host>

      <DataRow label="最近操作 / 模式" value={`${lastAction} / ${customMode ? '自定义' : '标准'}`} />
      <DataRow label="onStateChange 次数" value={String(visibleHistory)} />
    </ArkUiCaseShell>
  );
}
