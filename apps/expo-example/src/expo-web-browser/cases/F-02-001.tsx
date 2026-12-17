import * as WebBrowser from 'expo-web-browser';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Field, Panel, palette } from '../../ui';

const expected = '成功时由配置的回调返回 success；取消时返回 cancel 或 dismiss。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [url, setUrl] = useState('');
  const redirect = Linking.createURL('');
  async function verify() {
    const input = url.trim();
    if (!input.startsWith('https://'))
      throw new CaseConditionError('请填写你控制的测试 HTTPS 页面地址。');
    const result = await WebBrowser.openAuthSessionAsync(input, redirect);
    if (result.type === 'success') {
      if (result.url.split(/[?#]/)[0] !== redirect) throw new Error('回跳地址不符。');
      return '成功返回测试回调，参数内容未显示。';
    }
    if (result.type !== 'cancel' && result.type !== 'dismiss')
      throw new Error('认证会话返回：' + result.type);
    return '认证会话结束：' + result.type + '。成功回跳需单独点测。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'准备可回跳到 Expo 示例 scheme 的测试页，不填写生产认证地址或凭据。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>
            {'1. 将页面显示的「回跳地址」配置到你控制的测试 HTTPS 页。'}
          </Text>
          <Text style={styles.text}>
            {'2. 在「测试 HTTPS 页面」输入地址，点击「打开测试认证会话」，在测试网页主动触发回跳。'}
          </Text>
          <Text style={styles.text}>
            {'3. 再开一次会话并手动返回，或在鸿蒙用「结束等待」测试终止。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{'• 匹配回调地址时返回 success，界面不显示回调参数。'}</Text>
          <Text style={styles.text}>
            {'• 手动返回或终止应得到 cancel 或 dismiss，而不是 success。'}
          </Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="打开测试认证会话">
        <DataRow label="回跳地址" value={redirect} />
        <Field label="测试 HTTPS 页面" value={url} onChangeText={setUrl} autoCapitalize="none" />
        <ActionButton
          label="打开测试认证会话"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {String(Platform.OS) === 'harmony' && (
          <ActionButton
            label="结束等待"
            disabled={state.phase !== 'running'}
            onPress={() => WebBrowser.dismissAuthSession()}
          />
        )}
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
