import * as WebBrowser from 'expo-web-browser';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '配置正确的同源回调返回 success；直接进入普通页面可返回 failed。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (Platform.OS !== 'web') throw new CaseConditionError(`当前平台（${Platform.OS}）不支持 maybeCompleteAuthSession（仅 Web 支持）。`);
    const result = WebBrowser.maybeCompleteAuthSession();
    if (result.type !== 'success' && result.type !== 'failed')
      throw new Error('未知的 Web 回调状态。');
    if (result.type === 'failed') throw new CaseConditionError('会话未完成：' + result.message);
    return 'Web 认证回调已完成。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'需要 Web 的同源回调页面及已经打开的认证窗口。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 在 Web 用同源 HTTPS 测试回调打开本页。'}</Text>
          <Text style={styles.text}>
            {'2. 点击「检查 Web 回调状态」，查看返回是成功还是提示缺少有效会话。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 有相符的 Web 会话时返回 success。'}</Text>
          <Text style={styles.text}>
            {'• 普通页面或无对应会话时可能返回 failed；iOS / Android / HarmonyOS 等非 Web 平台显示条件不满足。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="检查 Web 回调完成状态">
        <ActionButton
          label="检查 Web 回调状态"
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
