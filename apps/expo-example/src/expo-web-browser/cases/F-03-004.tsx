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
    const warm = await WebBrowser.warmUpAsync();
    if (!warm.servicePackage) throw new CaseConditionError('没有可解除的浏览器服务。');
    const result = await WebBrowser.coolDownAsync(warm.servicePackage);
    if (result.servicePackage !== warm.servicePackage)
      throw new Error('解除连接返回的包名不一致。');
    return '已解除服务：' + result.servicePackage;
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
            {'1. 在 Android 点击「解除浏览器预热绑定」。页面用同一次操作先预热服务再按该包名解除。'}
          </Text>
          <Text style={styles.text}>{'2. 在 Result 对照解除操作返回的包名。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 解除返回的 servicePackage 和预热时相同。'}</Text>
          <Text style={styles.text}>{'• 没有可绑定的浏览器服务时显示条件不满足。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="解除浏览器预热绑定">
        <ActionButton
          label="解除浏览器预热绑定"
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
