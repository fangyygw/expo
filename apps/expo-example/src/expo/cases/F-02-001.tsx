import { StyleSheet, Text, View } from 'react-native';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '原生页面 IS_DOM 为 false，订阅期收到 1 次，移除后不再收到。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(scenarios['expo']![0]!);
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用原生 Demo 页面。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证消息订阅」。'}</Text>
          <Text style={styles.text}>
            {'2. 先订阅固定类型的消息并投递一次，再移除订阅、重发，核对实际接收次数。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'DOM 消息订阅与释放'}>
        <ActionButton
          label={'验证消息订阅'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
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
