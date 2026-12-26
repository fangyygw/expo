import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel, palette } from '../../ui';
import { diagnostics } from '../../validation/harmonyExtras';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '空白诊断消息被 ERR_LOGBOX_MESSAGE 拒绝；点击手动触发按钮后监听收到消息并弹出诊断提醒。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [received, setReceived] = useState('—');

  async function verifyValidation() {
    const api = diagnostics();
    if (!api.isEnabled()) {
      throw new CaseConditionError('当前为非 Debug 构建（diagnostics.isEnabled()=false）。');
    }
    try {
      api.show('   ');
    } catch (error) {
      const code = (error as { code?: string })?.code;
      assertResult(
        code === 'ERR_LOGBOX_MESSAGE' || /Missing error message/i.test(String(error)),
        `空白消息未返回 ERR_LOGBOX_MESSAGE：${String(error)}`
      );
      return `空白消息已按预期拒绝（code=${String(code ?? 'unknown')}）`;
    }
    throw new Error('空白诊断消息未触发预期拒绝。');
  }

  async function showSample() {
    const api = diagnostics();
    if (!api.isEnabled()) {
      throw new CaseConditionError('当前为非 Debug 构建（diagnostics.isEnabled()=false）。');
    }
    let captured = '';
    const sub = api.addMessageListener((msg) => {
      captured = msg;
      setReceived(msg);
    });
    try {
      const sample = 'Expo LogBox 示例诊断消息';
      api.show(sample);
      await new Promise((r) => setTimeout(r, 150));
      return `已触发 diagnostics.show()；监听收到：${captured || '等待原生事件'}`;
    } finally {
      sub.remove();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'需使用 Debug 构建且包含 @expo/log-box/diagnostics 伴生诊断入口；其他平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「校验空消息拦截」，确认空白输入抛出 ERR_LOGBOX_MESSAGE。'}</Text>
          <Text style={styles.text}>{'2. 可选点击「发送示例诊断弹窗」，目视确认弹出提醒并核对上方监听消息。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="诊断消息校验与展示">
        <DataRow label="最近监听收到" value={received} />
        <ActionRow>
          <ActionButton
            label="校验空消息拦截"
            disabled={state.phase === 'running'}
            onPress={() => void run(verifyValidation)}
          />
          <ActionButton
            label="发送示例诊断弹窗"
            tone="secondary"
            disabled={state.phase === 'running'}
            onPress={() => void run(showSample)}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
