import * as WebBrowser from 'expo-web-browser';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '返回 Android 自定义标签页服务信息。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS !== 'android')
      throw new CaseConditionError(`当前平台（${Platform.OS}）不支持 Android Custom Tabs（仅 Android 支持）。`);
    const result = await WebBrowser.getCustomTabsSupportingBrowsersAsync();
    if (!Array.isArray(result.browserPackages) || !Array.isArray(result.servicePackages))
      throw new Error('浏览器列表字段无效。');
    return JSON.stringify(result, null, 2);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'Android 真机并安装支持 Custom Tabs 的浏览器。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 在装有支持 Custom Tabs 的 Android 上点击「列出自定义标签页浏览器」。'}
          </Text>
          <Text style={styles.text}>{'2. 在 Result 查 browserPackages 与 servicePackages。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 两个字段都应是数组，环境无匹配服务时可为空。'}</Text>
          <Text style={styles.text}>{'• iOS / HarmonyOS 等非 Android 平台提示条件不满足。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="列出自定义标签页浏览器">
        <ActionButton
          label="列出自定义标签页浏览器"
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
