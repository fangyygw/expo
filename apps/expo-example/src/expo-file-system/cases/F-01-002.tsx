import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '从偏移 0 读回 10,42,30。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['expo-file-system']![1]!);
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
          <Text style={styles.text}>{'1. 点击「验证句柄偏移」。'}</Text>
          <Text style={styles.text}>
            {
              '2. 代码先写入 10、20、30，再定位到偏移 1 写入 42。查看 Result 中从头读取的 3 个字节。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'文件句柄与偏移'}>
        <ActionButton
          label={'验证句柄偏移'}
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
