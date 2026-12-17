import { StyleSheet, Text, View } from 'react-native';
import { useRef, useState } from 'react';
import type { DomWebViewRef } from '@expo/dom-webview';
import { FixtureWebView } from '../FixtureWebView';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '网页标题可见，onMessage 返回 fixture-ready。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const view = useRef<DomWebViewRef>(null);
  const [message, setMessage] = useState('等待网页');

  async function verify() {
    assertResult(message === 'fixture-ready', '尚未收到内置页面的加载消息');
    return 'onMessage：' + message;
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
          <Text style={styles.text}>{'1. 点击「核对加载消息」。'}</Text>
          <Text style={styles.text}>{'2. 先等到网页标题和「fixture-ready」消息出现。'}</Text>
          <Text style={styles.text}>{'3. 核对 Result 返回的消息等于 fixture-ready。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'加载内置页面与消息'}>
        <FixtureWebView view={view} onMessage={setMessage} />
        <DataRow label="消息" value={message} />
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
