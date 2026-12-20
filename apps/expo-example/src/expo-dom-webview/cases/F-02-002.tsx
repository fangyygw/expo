import { StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import type { DomWebViewRef } from '@expo/dom-webview';
import { FixtureWebView } from '../FixtureWebView';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette, DataRow } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '调用 reload() 后收到下一次 fixture-ready，加载回传次数递增。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const view = useRef<DomWebViewRef>(null);
  const [loads, setLoads] = useState(0);
  const loadsRef = useRef(0);
  const [beforeReload, setBeforeReload] = useState(0);
  const waiterRef = useRef<((nextCount: number) => void) | null>(null);

  useEffect(() => {
    return () => {
      waiterRef.current = null;
    };
  }, []);

  async function verify() {
    if (!view.current || loadsRef.current === 0) {
      throw new CaseConditionError('内置页面还未完成加载。');
    }
    const before = loadsRef.current;
    setBeforeReload(before);
    const nextCount = await new Promise<number>((resolve, reject) => {
      const timer = setTimeout(() => {
        waiterRef.current = null;
        reject(new Error('等待 reload() 后的 fixture-ready 超时（3000ms）。'));
      }, 3000);
      waiterRef.current = (count) => {
        clearTimeout(timer);
        waiterRef.current = null;
        resolve(count);
      };
      view.current?.reload();
    });
    assertResult(nextCount > before, `加载次数未增长：${before} -> ${nextCount}`);
    return `重载前加载次数：${before}\n重载后加载次数：${nextCount}`;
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
          <Text style={styles.text}>{'2. 等待 Result 自动判定 PASS 并核对加载次数递增。'}</Text>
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
            if (message === 'fixture-ready') {
              const next = loadsRef.current + 1;
              loadsRef.current = next;
              setLoads(next);
              waiterRef.current?.(next);
            }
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
