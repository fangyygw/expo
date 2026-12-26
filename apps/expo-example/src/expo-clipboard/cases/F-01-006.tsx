import * as Clipboard from 'expo-clipboard';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回布尔值，可与纯文本场景对照。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS !== 'ios')
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持独立 URL 剪贴板接口（仅 iOS 支持）。`);
    const value = await Clipboard.hasUrlAsync();
    if (typeof value !== 'boolean') throw new Error('未返回布尔值。');
    return '包含 URL：' + value;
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
          <Text style={styles.text}>{'1. 在 iOS 写入测试 URL，回到本页点「检测 URL 类型」。'}</Text>
          <Text style={styles.text}>{'2. 复制普通纯文本后再点一次同一按钮。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 独立 URL 类型返回 true，仅有普通文本时返回 false。'}</Text>
          <Text style={styles.text}>{'• Android / HarmonyOS 等非 iOS 平台提示条件不满足。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检测 URL 类型">
        <ActionButton
          label="检测 URL 类型"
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
