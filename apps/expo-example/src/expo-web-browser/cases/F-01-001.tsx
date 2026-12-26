import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';

const expected = '浏览器显示示例页面；点击「检查无效协议」时非法 URL 被拒绝。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    const result = await WebBrowser.openBrowserAsync('https://example.com', {
      toolbarColor: '#e5f1ff',
    });
    if (!['opened', 'cancel', 'dismiss', 'locked'].includes(result.type))
      throw new Error('浏览器返回类型未知。');
    return '浏览器返回 ' + result.type + '。请确认系统页面已出现。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用可联网的测试设备。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 点击「打开 example.com」，确认浏览器载入示例网页后手动返回 Demo。'}
          </Text>
          <Text style={styles.text}>
            {'2. 点击「检查无效协议」，查看 Result，确认不会再打开浏览器。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 网页确实显示，返回后 Result 给出浏览器状态。'}</Text>
          <Text style={styles.text}>
            {'• 无效协议返回 ERR_INVALID_URL，打开网页需要人工确认。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="打开网页并观察返回">
        <ActionButton
          label="打开 example.com"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <ActionButton
          label="检查无效协议"
          disabled={state.phase === 'running'}
          onPress={() =>
            void run(async () => {
              try {
                await WebBrowser.openBrowserAsync('invalid:example');
              } catch (error) {
                const code = (error as { code?: string } | null)?.code;
                const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
                if (
                  ['ERR_INVALID_URL', 'ERR_WEB_BROWSER_INVALID_URL', 'ERR_NO_MATCHING_ACTIVITY'].includes(
                    code ?? ''
                  ) ||
                  /WebBrowserInvalidURLException|provided URL is not valid/i.test(msg)
                ) {
                  return `已拒绝无效协议 · ${code ?? 'WebBrowserInvalidURLException'}`;
                }
                throw error;
              }
              throw new Error('未拒绝无效协议。');
            })
          }
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual={state.output?.startsWith('浏览器返回')}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
