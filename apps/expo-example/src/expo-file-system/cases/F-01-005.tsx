import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected =
  '两种新版复制保留中文文件和空子目录。未允许覆盖时保留 stale.txt，显式覆盖后移除旧文件并带上新内容。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['expo-file-system']![4]!);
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
          <Text style={styles.text}>{'1. 点击「验证目录复制和覆盖」。'}</Text>
          <Text style={styles.text}>
            {'2. 用例比较同步、异步和 legacy 副本，再检查拒绝覆盖与显式覆盖的结果。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'递归复制并替换目录'}>
        <ActionButton
          label={'验证目录复制和覆盖'}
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
