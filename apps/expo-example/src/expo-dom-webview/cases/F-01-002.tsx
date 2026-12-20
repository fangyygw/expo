import { StyleSheet, Text, View } from 'react-native';
import { useRef, useState } from 'react';
import type { DomWebViewRef } from '@expo/dom-webview';
import { FixtureWebView, type FixtureMessageEvent } from '../FixtureWebView';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '网页标题可见，onMessage 返回 fixture-ready 且包含 url / title 字段。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const view = useRef<DomWebViewRef>(null);
  const [message, setMessage] = useState('等待网页');
  const [lastEvent, setLastEvent] = useState<FixtureMessageEvent | null>(null);

  async function verify() {
    if (!lastEvent) {
      throw new CaseConditionError('内置页面还未完成加载，请等待「消息」显示 fixture-ready 后重试。');
    }
    assertResult(message === 'fixture-ready', '收到的消息不是 fixture-ready：' + message);
    assertResult(typeof lastEvent.url === 'string' && lastEvent.url.length > 0, 'nativeEvent.url 为空');
    assertResult(typeof lastEvent.title === 'string', 'nativeEvent.title 缺失');
    return `data=${lastEvent.data}\ntitle=${lastEvent.title || '(空)'}\nurl=${lastEvent.url.slice(0, 48)}...`;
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
          <Text style={styles.text}>{'1. 等待下方预览渲染出网页标题且「消息」变为 fixture-ready。'}</Text>
          <Text style={styles.text}>{'2. 点击「核对加载消息」。'}</Text>
          <Text style={styles.text}>{'3. 核对 Result 自动判定 PASS 并输出 data / title / url。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'加载内置页面与消息'}>
        <FixtureWebView view={view} onMessage={setMessage} onEvent={setLastEvent} />
        <DataRow label="消息" value={message} />
        <DataRow label="页面标题" value={lastEvent?.title ?? '等待网页'} />
        <ActionButton
          label={'核对加载消息'}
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
