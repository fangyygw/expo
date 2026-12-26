import * as WebBrowser from 'expo-web-browser';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = 'dismissBrowser() 返回 dismiss，浏览器消失。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS !== 'ios')
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持关闭应用内浏览器（仅 iOS 支持）。`);
    const opened = WebBrowser.openBrowserAsync('https://example.com');
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const dismissed = new Promise<{ type: WebBrowser.WebBrowserResultType.DISMISS }>(
        (resolve, reject) => {
          timer = setTimeout(() => void WebBrowser.dismissBrowser().then(resolve, reject), 1800);
        }
      );
      const [result] = await Promise.all([dismissed, opened]);
      if (result?.type !== 'dismiss') throw new Error('未返回 dismiss。');
      return '结果：' + result.type;
    } finally {
      clearTimeout(timer);
    }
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
          <Text style={styles.text}>{'1. 在 iOS 点击「打开并在约 2 秒后关闭」。'}</Text>
          <Text style={styles.text}>
            {'2. 先观察应用内浏览器出现，等待自动关闭，在 Demo 查看 Result。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 浏览器约两秒后关闭并返回 dismiss。'}</Text>
          <Text style={styles.text}>{'• Android / HarmonyOS 等非 iOS 平台使用外部/自定义标签页浏览器，此方法显示条件不满足。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="关闭应用内浏览器">
        <ActionButton
          label="打开并在约 2 秒后关闭"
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
