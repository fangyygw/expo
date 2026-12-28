import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { requireOptionalNativeModule, SharedObject, SharedRef } from 'expo-modules-core';
import { assertResult } from '../../validation/publicTypes';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';

const expected =
  'SharedRef 继承 SharedObject；原生 ImageRef 携带 nativeRefType="image"，纯 JS 基类为 unknown 或 undefined，子类支持自定义 nativeRefType、事件方法与 release()。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [log, setLog] = useState<string[]>([]);

  async function verify() {
    const started: string[] = [];
    const stopped: string[] = [];
    const values: number[] = [];
    let releasedCount = 0;

    class DemoSharedRef extends SharedRef<'demoRef', { update: (v: number) => void }> {
      override nativeRefType = 'demoRef';
      override startObserving(event: 'update') {
        started.push(event);
      }
      override stopObserving(event: 'update') {
        stopped.push(event);
      }
      override release() {
        releasedCount += 1;
        super.release();
      }
    }

    const nativeImage = await Image.loadAsync(require('../../../assets/image/sample.png'));
    let nativeImageType = '';
    let nativeIsSharedRef = false;
    try {
      nativeImageType = nativeImage.nativeRefType;
      nativeIsSharedRef = nativeImage instanceof SharedRef && nativeImage instanceof SharedObject;
    } finally {
      nativeImage.release();
    }

    const baseRef = new SharedRef();
    const ref = new DemoSharedRef();
    const listener = (v: number) => values.push(v);
    ref.addListener('update', listener);
    ref.emit('update', 42);
    const countOne = ref.listenerCount('update');
    ref.removeListener('update', listener);
    const countZero = ref.listenerCount('update');
    ref.addListener('update', () => {});
    ref.removeAllListeners('update');
    ref.release();
    ref.release();

    const entries = [
      `1. SharedRef === globalThis.expo.SharedRef: ${String(SharedRef === globalThis.expo.SharedRef)}`,
      `2. 原生 ImageRef: instanceof SharedRef=${String(nativeIsSharedRef)}, nativeRefType=${nativeImageType}`,
      `3. JS 基类 nativeRefType=${String(baseRef.nativeRefType)}, 子类 nativeRefType=${ref.nativeRefType}`,
      `4. instanceof SharedObject=${String(ref instanceof SharedObject)}, instanceof SharedRef=${String(ref instanceof SharedRef)}`,
      `5. emit('update', 42) -> [${values.join(', ')}], listenerCount: ${countOne} -> ${countZero} -> ${ref.listenerCount('update')}`,
      `6. start/stopObserving: [${started.join(', ')}] / [${stopped.join(', ')}], release 次数=${releasedCount}`,
    ];

    type ProbeRefInstance = {
      readonly nativeRefType: string;
      readonly value: string;
      release(): void;
    };
    const probe = requireOptionalNativeModule<{
      createProbeRef?: (value: string) => ProbeRefInstance;
    }>('ExpoExampleContracts');
    if (typeof probe?.createProbeRef === 'function') {
      const probeRef = probe.createProbeRef('hello-ref');
      try {
        assertResult(
          probeRef instanceof SharedRef &&
            probeRef instanceof SharedObject &&
            probeRef.nativeRefType === 'probe' &&
            probeRef.value === 'hello-ref',
          `ProbeRef 异常：type=${String(probeRef.nativeRefType)}, value=${String(probeRef.value)}`
        );
      } finally {
        probeRef.release();
      }
      entries.push('7. 原生 SharedRef(ProbeRef): instanceof SharedRef + nativeRefType=probe PASS');
    } else {
      entries.push('7. 原生 SharedRef(ProbeRef): 宿主未注册探针，跳过');
    }

    setLog(entries);
    assertResult(SharedRef === globalThis.expo.SharedRef, 'SharedRef 导出与全局引用不一致');
    assertResult(
      nativeIsSharedRef && nativeImageType === 'image',
      `原生 ImageRef nativeRefType 异常：${nativeImageType}`
    );
    assertResult(
      (baseRef.nativeRefType === 'unknown' || baseRef.nativeRefType === undefined) &&
        ref.nativeRefType === 'demoRef',
      `SharedRef.nativeRefType 值异常：base=${String(baseRef.nativeRefType)}, sub=${ref.nativeRefType}`
    );
    assertResult(
      ref instanceof SharedObject && ref instanceof SharedRef,
      'SharedRef 继承关系异常'
    );
    assertResult(
      values.join(',') === '42' &&
        countOne === 1 &&
        countZero === 0 &&
        ref.listenerCount('update') === 0,
      'SharedRef 事件行为异常'
    );
    assertResult(
      started.join(',') === 'update,update' &&
        stopped.join(',') === 'update,update' &&
        releasedCount === 2,
      'SharedRef 观察回调或 release() 异常'
    );
    return entries.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>直接使用导出的 SharedRef 基类验证属性、事件与释放方法。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 点击「验证 SharedRef 引用与释放」。</Text>
          <Text style={styles.text}>2. 查看 nativeRefType、继承关系、事件流与 release() 记录。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="SharedRef 属性、事件与 release()">
        <DataRow label="已执行步骤" value={log.length > 0 ? `${log.length} 步` : '未执行'} />
        {log.length > 0 ? (
          <View style={styles.logBox}>
            {log.map((line, index) => (
              <Text key={`${index}-${line}`} selectable style={styles.logText}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
        <ActionButton
          label="验证 SharedRef 引用与释放"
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
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
  logBox: {
    backgroundColor: palette.surfaceRaised,
    borderColor: palette.line,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 10,
  },
  logText: { color: palette.text, fontFamily: 'monospace', fontSize: 11, lineHeight: 16 },
});
