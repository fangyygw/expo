import { StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回剪贴板是否含文本的布尔值。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const result = await Clipboard.hasStringAsync();
    if (typeof result !== 'boolean') throw new Error('未返回布尔值。');
    return '包含文本：' + result;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'请使用测试剪贴板内容。写入操作会替换当前剪贴板。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 复制一段测试纯文本，回到 Demo 点击「检测文本」。'}</Text>
          <Text style={styles.text}>
            {'2. 再通过「复制内置 PNG」用例写入测试图片，回来点同一个按钮。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 纯文本样本返回 true。'}</Text>
          <Text style={styles.text}>{'• 仅有图片时返回 false；检查只回显布尔值。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查文本是否存在">
        <ActionButton
          label="检测文本"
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
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
