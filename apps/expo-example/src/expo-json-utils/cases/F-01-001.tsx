import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '嵌套值为「鸿蒙」，list 有 2 项，empty 回退到 ok。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['expo-json-utils']![0]!);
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
          <Text style={styles.text}>{'1. 点击「验证 JSON 字典」。'}</Text>
          <Text style={styles.text}>
            {'2. 查看 Result。样本包含 a.message、list 和 empty 三个顶层字段。'}
          </Text>
          <Text style={styles.text}>
            {'3. 确认验证涵盖把 list 当字符串读取及查询继承字段 toString。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
          <Text style={styles.text}>{'• 读取错误类型会抛出异常，继承字段返回 undefined。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取嵌套值和错误类型'}>
        <ActionButton
          label={'验证 JSON 字典'}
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
