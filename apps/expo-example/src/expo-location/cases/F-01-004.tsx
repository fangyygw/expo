import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "navigator.geolocation 具有 getCurrentPosition、watchPosition 和 clearWatch。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const hadNavigator = typeof globalThis.navigator === 'object' && globalThis.navigator !== null;
    const prevNavigator = globalThis.navigator;
    const descriptor = hadNavigator
      ? Object.getOwnPropertyDescriptor(prevNavigator, 'geolocation')
      : undefined;
    try {
      API.installWebGeolocationPolyfill();
      const geo = globalThis.navigator?.geolocation;
      assertResult(
        geo &&
          [geo.getCurrentPosition, geo.watchPosition, geo.clearWatch].every(
            (method) => typeof method === 'function'
          ),
        '缺少地理定位兼容入口。'
      );
      return 'getCurrentPosition / watchPosition / clearWatch 三个成员均可调用；执行后已恢复原 navigator.geolocation。';
    } finally {
      if (hadNavigator) {
        if (descriptor) Object.defineProperty(prevNavigator, 'geolocation', descriptor);
        else if (Object.prototype.hasOwnProperty.call(prevNavigator, 'geolocation')) {
          Reflect.deleteProperty(prevNavigator, 'geolocation');
        }
      }
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在独立测试包运行。执行后恢复 navigator.geolocation 原值。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对地理定位兼容入口」。"}</Text>
        <Text>{"2. 检查「执行结果」是否列出三个可调用成员。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对地理定位兼容入口"}>
        <ActionButton
          label={"核对地理定位兼容入口"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
