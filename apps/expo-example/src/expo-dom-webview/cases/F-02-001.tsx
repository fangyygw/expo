import { StyleSheet, Text, View } from 'react-native';
import { useRef, useState } from 'react';
import type { DomWebViewRef } from '@expo/dom-webview';
import { FixtureWebView } from '../FixtureWebView';
import { CaseConditionError } from '../../registry';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '网页文字更新，onMessage 收到 text-updated。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const view = useRef<DomWebViewRef>(null);
  const [loads, setLoads] = useState(0);
  const [updated, setUpdated] = useState(false);

  async function verify() {
    if (!view.current || loads === 0) throw new CaseConditionError('内置页面还未完成加载。');
    setUpdated(false);
    view.current.injectJavaScript(
      "document.getElementById('marker').textContent = '文字已更新'; window.ReactNativeWebView.postMessage('text-updated'); true;"
    );
    return '已提交脚本，查看预览和页面回传。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>
            {'使用内置 HTML 测试页。等待「加载回传次数」大于 0 后再操作。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「更新网页文字」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对预览从「内置 WebView 页面」变为「文字已更新」，消息变为 text-updated。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'执行脚本并回传'}>
        <FixtureWebView
          view={view}
          onMessage={(message) => {
            if (message === 'fixture-ready') setLoads((value) => value + 1);
            if (message === 'text-updated') setUpdated(true);
          }}
        />
        <DataRow label="加载回传次数" value={String(loads)} />
        <DataRow label="消息" value={updated ? 'text-updated' : '等待消息'} />
        <ActionButton
          label={'更新网页文字'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={updated} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
