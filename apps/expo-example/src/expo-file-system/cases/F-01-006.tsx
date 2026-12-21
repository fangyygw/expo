import { StyleSheet, Text, View } from 'react-native';
import { execute, checks } from '../../validation/checks';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
const expected = '五次操作均被拒绝，keep.txt 仍为 keep，目录没有新增残留。';
export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return execute(checks['expo-file-system']![5]!);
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
          <Text style={styles.text}>{'1. 点击「验证非法复制目标」。'}</Text>
          <Text style={styles.text}>
            {
              '2. 用例依次尝试未允许覆盖已存在目标、复制不存在的源文件、目录复制到文件、文件复制到不存在的目录、复制到缺少父目录的路径（HarmonyOS 额外校验覆盖自身与复制到子树）。'
            }
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'复制边界与失败清理'}>
        <ActionButton
          label={'验证非法复制目标'}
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
