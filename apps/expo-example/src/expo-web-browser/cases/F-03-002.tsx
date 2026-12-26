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
    const result = await WebBrowser.warmUpAsync();
    try {
      if (!result.servicePackage) throw new CaseConditionError('当前无可预热的浏览器服务。');
      return '已预热：' + result.servicePackage;
    } finally {
      await WebBrowser.coolDownAsync(result.servicePackage);
    }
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
            {'1. 在 Android 点击「预热自定义标签页」，等待绑定默认服务。'}
          </Text>
          <Text style={styles.text}>{'2. 查看 Result 的服务包名，操作结束会解除连接。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 存在可用服务时返回 servicePackage 并显示包名。'}</Text>
          <Text style={styles.text}>{'• 无匹配服务时显示条件不满足。'}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="预热自定义标签页">
        <ActionButton
          label="预热自定义标签页"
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
