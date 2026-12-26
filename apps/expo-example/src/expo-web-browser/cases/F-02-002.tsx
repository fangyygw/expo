import * as WebBrowser from 'expo-web-browser';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '等待状态结束并返回 dismiss。鸿蒙浏览器本身需要手动返回。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (!['ios', 'web', 'harmony'].includes(String(Platform.OS)))
      throw new CaseConditionError('当前平台不提供此关闭用法。');
    const pending = WebBrowser.openAuthSessionAsync('https://example.com', 'expoexample://auth');
    let invoked = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const closing = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        try {
          WebBrowser.dismissAuthSession();
          invoked = true;
        } catch (error) {
          reject(error);
        }
      }, 2000);
    });
    try {
      const result = await Promise.race([pending, closing]);
      if (!invoked)
        throw new CaseConditionError('会话在调用结束方法之前就返回了，请延迟手动返回。');
      if (result.type !== 'dismiss') throw new Error('会话未由结束操作关闭：' + result.type);
      return '认证会话已结束 · dismiss';
    } catch (error) {
      const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      if (
        Platform.OS === 'ios' &&
        /WebAuthSessionFailedToStartException|authentication session could not be started/i.test(msg)
      ) {
        await Promise.resolve(WebBrowser.dismissAuthSession());
        throw new CaseConditionError(
          '当前 iOS 26（UIScene 生命周期）下上游 expo-web-browser WebAuthSession.swift 读取已废弃的 UIApplication.shared.keyWindow 为空，导致 ASWebAuthenticationSession.start() 返回 false（WebAuthSessionFailedToStartException）；dismissAuthSession() 空闲调用校验无异常。'
        );
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'官网标注 iOS / Web，鸿蒙额外实现结束本地等待。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「打开并在约 2 秒后结束」，观察测试浏览器出现。'}
          </Text>
          <Text style={styles.text}>
            {'2. 等待约两秒，鸿蒙如仍停在浏览器就手动返回。查看 Result。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 结束方法被调用且会话返回 dismiss。'}</Text>
          <Text style={styles.text}>
            {'• 若手动返回早于结束方法执行，结果会提示重试，不能据此验证自动结束。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="结束测试认证会话">
        <ActionButton
          label="打开并在约 2 秒后结束"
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
