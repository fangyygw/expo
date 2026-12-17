import { StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { htmlSample, textSample, urlSample } from '../clipboardCases';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '读回与预期样本一致，其他剪贴板内容不显示。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function read(format: Clipboard.StringFormat) {
    const value = await Clipboard.getStringAsync({ preferredFormat: format });
    if (value !== (format === Clipboard.StringFormat.HTML ? htmlSample : textSample))
      throw new CaseConditionError('请先在写入用例中准备匹配的测试样本。');
    return '已读回测试样本：' + value;
  }
  async function verify() {
    return read(Clipboard.StringFormat.PLAIN_TEXT);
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
          <Text style={styles.text}>
            {'1. 在「复制纯文本或 HTML」用例写入纯文本，回到本页点「读取纯文本」。'}
          </Text>
          <Text style={styles.text}>{'2. 再去写入 HTML，回来点「读取 HTML」。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 只回显用例预设的测试样本。'}</Text>
          <Text style={styles.text}>
            {'• 格式或样本不匹配时显示条件不满足，不展示其他剪贴板内容。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取纯文本或 HTML">
        <ActionButton
          label="读取纯文本"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="读取 HTML"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => read(Clipboard.StringFormat.HTML))}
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
