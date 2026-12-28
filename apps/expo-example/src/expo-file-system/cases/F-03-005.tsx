import { StyleSheet, Text, View } from 'react-native';
import { execute } from '../../validation/checks';
import { scenarios } from '../../validation/scenarios';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '越界/负偏移校验通过，非幂等重复删除被拒绝且幂等重复删除完成，样本文件不存在。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(scenarios['expo-file-system']![4]!);
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用应用缓存中的本次临时样本。无需相册或存储权限。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「验证负偏移与重复删除」。'}</Text>
          <Text style={styles.text}>
            {
              '2. 用例按平台校验负偏移拒绝（HarmonyOS 测 legacy -1，Android 测 FileHandle.offset = -1，iOS 避免 UInt64 崩溃），随后校验越界 EOF 读取、非幂等与幂等重复删除。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'负数偏移与重复删除'}>
        <ActionButton
          label={'验证负偏移与重复删除'}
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
