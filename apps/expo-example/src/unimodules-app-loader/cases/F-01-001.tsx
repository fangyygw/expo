import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '重复事件仅保留 1 条，另一实例能读出并确认，确认后队列为 0 项。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['unimodules-app-loader']![0]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'该包仅提供原生宿主服务接口（无公开 JS API）。HarmonyOS 通过内置 ExpoExampleContracts 原生探针验证契约；未集成该原生探针的平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证事件队列」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看 Result。用例将相同的 workId 57 和任务名 test 入队两次。'}
          </Text>
          <Text style={styles.text}>{'3. 核对另一实例仅读到 1 项；确认后原实例队列为空。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'确认后台事件入队与去重'}>
        <ActionButton
          label={'验证事件队列'}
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
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
