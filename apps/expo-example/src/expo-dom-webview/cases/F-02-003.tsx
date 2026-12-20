import { StyleSheet, Text, View } from 'react-native';
import { useRef, useState } from 'react';
import type { DomWebViewRef } from '@expo/dom-webview';
import { FixtureWebView } from '../FixtureWebView';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Panel, palette, DataRow } from '../../ui';

const expected = '预览从页首滚至目标附近，「滚动目标」绿色区域在容器内可见。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const view = useRef<DomWebViewRef>(null);
  const [loads, setLoads] = useState(0);

  async function verify() {
    if (!view.current || loads === 0) throw new CaseConditionError('内置页面还未完成加载。');
    view.current.scrollTo({ x: 0, y: 660, animated: false });
    return '前置检查通过：已调用 scrollTo({ x: 0, y: 660, animated: false })，请目检绿色「滚动目标」区域是否可见。';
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
          <Text style={styles.text}>{'1. 点击「滚到目标位置」。'}</Text>
          <Text style={styles.text}>
            {'2. 核对预览出现绿色「滚动目标」；可点击「平滑回到顶部」再测带动画滚动。'}
          </Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'滚动到目标区域'}>
        <FixtureWebView
          view={view}
          onMessage={(message) => {
            if (message === 'fixture-ready') setLoads((value) => value + 1);
          }}
        />
        <DataRow label="加载回传次数" value={String(loads)} />
        <ActionRow>
          <ActionButton
            label={'滚到目标位置'}
            disabled={state.phase === 'running'}
            onPress={() => void run(verify)}
          />
          <ActionButton
            label={'平滑回到顶部'}
            tone="secondary"
            disabled={loads === 0}
            onPress={() => view.current?.scrollTo({ x: 0, y: 0, animated: true })}
          />
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
