import { useState } from 'react';
import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Note, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'EventEmitter 可正常注册与移除监听且监听计数还原；全部 11 个公开枚举及别名引用一致。';

type CountableEmitter = {
  addListener: (eventName: string, listener: (...args: unknown[]) => void) => {
    remove: () => void;
  };
  listenerCount?: (eventName: string) => number;
};

function checkEnumEntries(
  label: string,
  enumObj: Record<string, string | number>,
  entries: ReadonlyArray<[string, string | number]>
) {
  for (const [key, value] of entries) {
    assertResult(
      enumObj[key] === value,
      `${label}.${key} 期望 ${String(value)}，实际 ${String(enumObj[key])}`
    );
  }
  return `${label}(${entries.length}项)=OK`;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const steps: string[] = [];
    const emitter = API.EventEmitter as unknown as CountableEmitter;
    assertResult(
      emitter && typeof emitter.addListener === 'function',
      'Location.EventEmitter 缺少 addListener 方法。'
    );
    const eventName = 'Expo.locationChanged';
    const hasCount = typeof emitter.listenerCount === 'function';
    const beforeCount = hasCount ? emitter.listenerCount!(eventName) : undefined;
    let subscription: { remove: () => void } | undefined;
    let duringCount: number | undefined;
    try {
      subscription = emitter.addListener(eventName, () => {});
      assertResult(
        subscription && typeof subscription.remove === 'function',
        'addListener 返回值缺少 remove 方法。'
      );
      duringCount = hasCount ? emitter.listenerCount!(eventName) : undefined;
      if (hasCount) {
        assertResult(
          duringCount === beforeCount! + 1,
          `注册监听后计数异常：before=${beforeCount}，during=${duringCount}`
        );
      }
    } finally {
      subscription?.remove();
    }
    const afterCount = hasCount ? emitter.listenerCount!(eventName) : undefined;
    if (hasCount) {
      assertResult(
        afterCount === beforeCount,
        `移除监听后计数未还原：before=${beforeCount}，after=${afterCount}`
      );
    }
    steps.push(
      hasCount
        ? `[步骤1] EventEmitter(${eventName}) 监听计数：${beforeCount} -> ${duringCount} -> ${afterCount}`
        : `[步骤1] EventEmitter(${eventName}) addListener/remove 调用成功（无 listenerCount）`
    );

    assertResult(API.Accuracy === API.LocationAccuracy, 'Accuracy 与 LocationAccuracy 引用不一致。');
    assertResult(
      API.ActivityType === API.LocationActivityType,
      'ActivityType 与 LocationActivityType 引用不一致。'
    );
    assertResult(
      API.GeofencingEventType === API.LocationGeofencingEventType,
      'GeofencingEventType 与 LocationGeofencingEventType 引用不一致。'
    );
    assertResult(
      API.GeofencingRegionState === API.LocationGeofencingRegionState,
      'GeofencingRegionState 与 LocationGeofencingRegionState 引用不一致。'
    );
    steps.push('[步骤2] 4 组枚举别名引用一致（===）');

    const enumChecks = [
      checkEnumEntries('LocationAccuracy', API.LocationAccuracy, [
        ['Lowest', 1],
        ['Low', 2],
        ['Balanced', 3],
        ['High', 4],
        ['Highest', 5],
        ['BestForNavigation', 6],
      ]),
      checkEnumEntries('Accuracy', API.Accuracy, [
        ['Lowest', 1],
        ['Balanced', 3],
        ['BestForNavigation', 6],
      ]),
      checkEnumEntries('LocationActivityType', API.LocationActivityType, [
        ['Other', 1],
        ['AutomotiveNavigation', 2],
        ['Fitness', 3],
        ['OtherNavigation', 4],
        ['Airborne', 5],
      ]),
      checkEnumEntries('ActivityType', API.ActivityType, [
        ['Other', 1],
        ['Fitness', 3],
        ['Airborne', 5],
      ]),
      checkEnumEntries('LocationGeofencingEventType', API.LocationGeofencingEventType, [
        ['Enter', 1],
        ['Exit', 2],
      ]),
      checkEnumEntries('GeofencingEventType', API.GeofencingEventType, [
        ['Enter', 1],
        ['Exit', 2],
      ]),
      checkEnumEntries('LocationGeofencingRegionState', API.LocationGeofencingRegionState, [
        ['Unknown', 0],
        ['Inside', 1],
        ['Outside', 2],
      ]),
      checkEnumEntries('GeofencingRegionState', API.GeofencingRegionState, [
        ['Unknown', 0],
        ['Inside', 1],
        ['Outside', 2],
      ]),
      checkEnumEntries('MotionActivityConfidence', API.MotionActivityConfidence, [
        ['Low', 0],
        ['Medium', 1],
        ['High', 2],
      ]),
      checkEnumEntries('MotionActivityType', API.MotionActivityType, [
        ['Automotive', 'automotive'],
        ['Cycling', 'cycling'],
        ['Running', 'running'],
        ['Walking', 'walking'],
        ['Stationary', 'stationary'],
        ['Unknown', 'unknown'],
      ]),
      checkEnumEntries('PermissionStatus', API.PermissionStatus, [
        ['GRANTED', 'granted'],
        ['UNDETERMINED', 'undetermined'],
        ['DENIED', 'denied'],
      ]),
    ];
    steps.push(`[步骤3] 11 个枚举校验通过：${enumChecks.join('，')}`);
    setLogs(steps);
    return steps.join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用安装了定位模块的测试设备（iOS / Android / HarmonyOS 通用，无需定位权限）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「校验事件发射器与公开枚举」。'}</Text>
        <Text>
          {'2. 查看「交互测试」中的步骤日志及「执行结果」，核对 EventEmitter 监听计数与 11 个枚举校验项。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="校验事件发射器与公开枚举">
        <ActionButton
          label="校验事件发射器与公开枚举"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {logs.length > 0 ? <Note>{logs.join('\n')}</Note> : null}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
