import { DomWebView, WebView } from '@expo/dom-webview';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const html = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><title>注入对象验证</title></head>
<body style="font:16px sans-serif;padding:12px;color:#122033;">
  <div id="status">等待脚本注入...</div>
</body>
</html>`;
const source = { uri: 'data:text/html;charset=UTF-8,' + encodeURIComponent(html) };
const expected = 'WebView === DomWebView，injectedObjectJson 与前置注入标记均正确回传。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [payloadText, setPayloadText] = useState('等待回传');

  async function verify() {
    assertResult(WebView === DomWebView, 'WebView 导出应与 DomWebView 严格恒等');
    if (payloadText === '等待回传') {
      throw new CaseConditionError('页面尚未完成脚本回传，请稍候看到回传 JSON 后再点击核对。');
    }
    const parsed = JSON.parse(payloadText) as {
      sdk?: number;
      platform?: string;
      beforeLoaded?: boolean;
    };
    assertResult(parsed.sdk === 57, 'injectedJavaScriptObject.sdk 不匹配：' + String(parsed.sdk));
    assertResult(
      parsed.platform === Platform.OS,
      'injectedJavaScriptObject.platform 不匹配：' + String(parsed.platform)
    );
    assertResult(parsed.beforeLoaded === true, 'injectedJavaScriptBeforeContentLoaded 未执行');
    return `WebView === DomWebView ✓\n回传负载：${payloadText}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'使用内置 HTML 页面，无需联网。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 等待下方「回传负载」显示 JSON 数据。'}</Text>
          <Text style={styles.text}>{'2. 点击「核对注入对象与前置脚本」。'}</Text>
          <Text style={styles.text}>{'3. 核对 Result 自动判定 PASS。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'WebView 别名与注入对象/前置脚本'}>
        <WebView
          source={source}
          containerStyle={{ height: 120, flex: 0 }}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          injectedJavaScriptObject={{ sdk: 57, platform: Platform.OS }}
          injectedJavaScriptBeforeContentLoaded="window.__EXPO_BEFORE_LOADED__ = true; true;"
          injectedJavaScript={`(function() {
            var raw = typeof window.ReactNativeWebView.injectedObjectJson === 'function'
              ? window.ReactNativeWebView.injectedObjectJson()
              : '{}';
            var obj = JSON.parse(raw || '{}');
            obj.beforeLoaded = Boolean(window.__EXPO_BEFORE_LOADED__);
            var text = JSON.stringify(obj);
            var el = document.getElementById('status');
            if (el) el.textContent = '已回传: ' + text;
            window.ReactNativeWebView.postMessage(text);
          })(); true;`}
          onMessage={({ nativeEvent }) => setPayloadText(nativeEvent.data)}
        />
        <DataRow label="回传负载" value={payloadText} />
        <ActionButton
          label={'核对注入对象与前置脚本'}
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
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
