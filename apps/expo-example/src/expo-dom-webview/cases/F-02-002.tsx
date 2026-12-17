import { StyleSheet, Text, View } from 'react-native';
import { useRef, useState } from 'react';
import type { DomWebViewRef } from '@expo/dom-webview';
import { FixtureWebView } from '../FixtureWebView';
import { CaseConditionError } from '../../registry';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';

const expected = '收到下一次 fixture-ready，网页内容重新显示。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const view = useRef<DomWebViewRef>(null);
  const [loads, setLoads] = useState(0);

  const [beforeReload, setBeforeReload] = useState(0);

  async function verify() {
    if (!view.current || loads === 0) throw new CaseConditionError('内置页面还未完成加载。');
    setBeforeReload(loads);
    view.current.reload();
    return '已请求重载，等待下一次加载回传。';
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
          <Text style={styles.text}>{'1. 点击「重载内置网页」。'}</Text>
          <Text style={styles.text}>{'2. 核对加载回传总次数比重载前增加一条。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'重载内置网页'}>
        <FixtureWebView
          view={view}
          onMessage={(message) => {
            if (message === 'fixture-ready') setLoads((value) => value + 1);
          }}
        />
        <DataRow label="加载回传次数" value={String(loads)} />
        <DataRow label="重载前加载次数" value={String(beforeReload)} />
        <ActionButton
          label={'重载内置网页'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected={expected}
          state={state}
          manual
          ready={state.phase === 'success' && loads > beforeReload}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
