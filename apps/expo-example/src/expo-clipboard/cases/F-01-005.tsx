import * as Clipboard from 'expo-clipboard';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { urlSample } from '../clipboardCases';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'URL 类型可被单独识别，无 URL 时返回 null。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS !== 'ios')
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持独立 URL 剪贴板接口（仅 iOS 支持）。`);
    const value = await Clipboard.getUrlAsync();
    if (value === null) return '没有 URL 类型内容（null）。';
    if (value !== urlSample) throw new CaseConditionError('请准备示例 URL，其他内容不显示。');
    return value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS 真机。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在 iOS 先用「写入测试 URL」准备样本，再点击「读取 URL」。'}
          </Text>
          <Text style={styles.text}>{'2. 再复制一段普通纯文本并重新读取。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>
            {'• 存在测试 URL 时显示完整测试地址；没有 URL 类型时返回 null。'}
          </Text>
          <Text style={styles.text}>{'• 其他地址不回显，避免把用户数据当作测试结果。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="读取 URL 类型">
        <ActionButton
          label="读取 URL"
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
