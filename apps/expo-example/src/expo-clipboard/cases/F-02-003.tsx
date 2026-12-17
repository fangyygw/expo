import { StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回布尔值，可以与仅含文本时比较。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const value = await Clipboard.hasImageAsync();
    if (typeof value !== 'boolean') throw new Error('未返回布尔值。');
    return '包含图片：' + value;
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
          <Text style={styles.text}>{'1. 写入内置测试图片后点「检测图片类型」。'}</Text>
          <Text style={styles.text}>{'2. 用纯文本测试内容覆盖剪贴板，再点一次检测。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 剪贴板含图片时返回 true，只含文本时返回 false。'}</Text>
          <Text style={styles.text}>{'• 检测只显示是否有图片，不读取图片数据。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查剪贴板是否含图片">
        <ActionButton
          label="检测图片类型"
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
