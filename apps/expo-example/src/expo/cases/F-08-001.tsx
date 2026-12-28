import { setEnableLogging, unstable_getConnectionInfo } from 'expo/devtools';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

const expected =
  'setEnableLogging(true/false) 均返回 undefined 且不抛错；切换后恢复关闭状态；连接信息可读或给出明确原因。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    assertResult(typeof setEnableLogging === 'function', 'expo/devtools 未导出 setEnableLogging。');
    const enabledResult = setEnableLogging(true);
    steps.log(`setEnableLogging(true) → ${String(enabledResult)}`);
    const disabledResult = setEnableLogging(false);
    steps.log(`setEnableLogging(false) → ${String(disabledResult)}`);
    assertResult(
      enabledResult === undefined && disabledResult === undefined,
      'setEnableLogging 返回值应为 undefined。'
    );
    let connection = '';
    try {
      const info = unstable_getConnectionInfo();
      connection = `${info.devServer || '(空)'} · 协议 v${info.protocolVersion} · ${info.useWss ? 'wss' : 'ws'}`;
    } catch (error) {
      connection = `不可用（${error instanceof Error ? error.message : String(error)}）`;
    }
    steps.log(`unstable_getConnectionInfo() → ${connection}`);
    return `日志开关切换正常 · 连接信息：${connection}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'无需连接开发服务器；用例结束后日志开关恢复为关闭。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「切换 DevTools 日志」。'}</Text>
          <Text style={styles.text}>{'2. 核对步骤日志中的两次返回值与连接信息，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'expo/devtools setEnableLogging'}>
        <ActionButton
          label={'切换 DevTools 日志'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLog lines={steps.lines} />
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
