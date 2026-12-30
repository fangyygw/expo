import { useState } from 'react';

import { ActionButton, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { ArkUiCaseShell, ChipRow } from '../ArkUiCaseShell';
import { ArkModifiers, ArkUI } from '../arkUiLoader';

const expected =
  'Toast 声明式组件与 showToast 命令式 API 均调用鸿蒙系统 promptAction.showToast，支持自定义时长、位置、背景色与文字色，并返回 Promise<true>。';

export default function ArkUIToastCase() {
  const [trigger, setTrigger] = useState(0);
  const [toastMsg, setToastMsg] = useState('声明式 ArkUI Toast 提示');
  const [imperativeCount, setImperativeCount] = useState(0);
  const [lastResult, setLastResult] = useState('待触发');

  async function fireImperative(styled: boolean) {
    const ok = await ArkUI.showToast(
      styled
        ? {
            message: `命令式蓝色 Toast #${imperativeCount + 1}`,
            duration: 2000,
            bottom: 120,
            backgroundColor: '#0a59f7',
            textColor: '#ffffff',
            showMode: 'default',
          }
        : {
            message: `系统默认 Toast #${imperativeCount + 1}`,
            duration: 1800,
          }
    );
    setImperativeCount((n) => n + 1);
    setLastResult(`showToast() => ${String(ok)}`);
  }

  return (
    <ArkUiCaseShell
      componentName="Toast"
      title="Toast 声明式提示与 showToast 命令式 API"
      steps={[
        '点击「声明式触发 Toast」，通过递增 <Toast trigger={n} /> 弹出系统底部 Toast。',
        '点击「命令式默认 Toast」与「命令式蓝色 Toast」，验证 await showToast(...) 弹出对应样式提示并返回 true。',
        '点击「记录并校验组件状态」，将自动执行一次真实 showToast 校验。',
      ]}
      expected={expected}
      onVerify={async () => {
        assertResult(typeof ArkUI.Toast === 'function', 'ArkUI.Toast 未正确导出');
        assertResult(typeof ArkUI.showToast === 'function', 'ArkUI.showToast 未正确导出');
        const ok = await ArkUI.showToast({
          message: 'ArkUI Toast 校验通过',
          duration: 1500,
          backgroundColor: '#0f766e',
          textColor: '#ffffff',
        });
        assertResult(ok === true, `showToast 返回值异常: ${String(ok)}`);
        setImperativeCount((n) => n + 1);
        setLastResult('showToast() => true');
        return `Toast declarativeTriggers=${trigger} · imperativeCalls=${imperativeCount + 1} · showToast=true`;
      }}>
      <ChipRow>
        <ActionButton
          label="声明式触发 Toast"
          onPress={() => {
            setToastMsg(`声明式 Toast 第 ${trigger + 1} 次触发`);
            setTrigger((t) => t + 1);
            setLastResult(`declarative trigger=${trigger + 1}`);
          }}
        />
        <ActionButton label="命令式默认 Toast" onPress={() => void fireImperative(false)} />
        <ActionButton label="命令式蓝色 Toast" onPress={() => void fireImperative(true)} />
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
              HarmonyOS promptAction.showToast
            </ArkUI.Text>
            <ArkUI.Text fontSize={12} fontColor="#64748b">
              支持声明式 &lt;Toast /&gt; 与命令式 showToast() 双入口
            </ArkUI.Text>
          </ArkUI.Column>
          <ArkUI.Button
            label="弹一条"
            controlSize="small"
            buttonStyle="emphasized"
            onClick={() => {
              setToastMsg(`ArkUI 按钮触发 Toast #${trigger + 1}`);
              setTrigger((t) => t + 1);
            }}
          />
          <ArkUI.Toast
            trigger={trigger}
            message={toastMsg}
            duration={1800}
            bottom={100}
            backgroundColor="#1e293b"
            textColor="#ffffff"
          />
        </ArkUI.Row>
      </ArkUI.Host>

      <DataRow label="声明式 / 命令式次数" value={`${trigger} / ${imperativeCount}`} />
      <DataRow label="最近结果" value={lastResult} />
    </ArkUiCaseShell>
  );
}
