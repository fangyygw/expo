import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { checks, execute } from '../../validation/checks';

const expected = '带逗号与引号的字符串序列化后可无损解析往返，且重复键被拒绝；未集成原生契约探针的平台显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'该包仅提供原生宿主库（无公开 JS API）。HarmonyOS 通过内置 ExpoExampleContracts 原生探针验证 RFC 8941 契约；未集成该原生探针的平台显示条件不满足。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证结构化响应头契约」。'}</Text>
          <Text style={styles.text}>{'2. 查看 Result，确认逗号/引号转义往返成功且重复字段被拒绝。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="结构化字段序列化、转义往返与重复键拦截">
        <ActionButton
          label="验证结构化响应头契约"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(checks['expo-structured-headers']![0]!))}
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
