import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected =
  '第一次创建收到目录变更事件（HarmonyOS/Android 为 created，iOS 为 modified）；移除后再次创建，事件次数不增加。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['expo-file-system']![2]!);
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
          <Text style={styles.text}>{'1. 点击「验证目录订阅」。'}</Text>
          <Text style={styles.text}>
            {
              '2. 代码先订阅目录，再创建 item.txt。收到预期变更事件后移除订阅，并创建 after-removal.txt。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'目录变化订阅'}>
        <ActionButton
          label={'验证目录订阅'}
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
