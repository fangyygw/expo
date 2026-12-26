import * as Clipboard from 'expo-clipboard';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { urlSample } from '../clipboardCases';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '回读和样本 URL 完全一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS !== 'ios')
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持独立 URL 剪贴板接口（仅 iOS 支持）。`);
    await Clipboard.setUrlAsync(urlSample);
    if ((await Clipboard.getUrlAsync()) !== urlSample) throw new Error('URL 回读与样本不符。');
    return '已写入并读回测试 URL。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'iOS 真机。写入会替换剪贴板。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在 iOS 点击「写入测试 URL」，将 https://example.com/ 写入剪贴板。'}
          </Text>
          <Text style={styles.text}>{'2. 等程序回读并核对，再到 URL 读取用例复查。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 返回的 URL 与测试地址一致。'}</Text>
          <Text style={styles.text}>
            {'• Android / HarmonyOS 等非 iOS 平台会显示平台条件不满足，原剪贴板不会被这一步替换。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="写入 URL 类型">
        <ActionButton
          label="写入测试 URL"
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
