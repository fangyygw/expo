import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'iOS 返回符合 UUID 格式的厂商标识（解锁前可能为 null）；HarmonyOS/Android/Web 为 iOS 特有 API，直接显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') {
      let unavailableCode = '';
      try {
        await API.getIosIdForVendorAsync();
      } catch (error) {
        unavailableCode = typeof error === 'object' && error && 'code' in error ? String(error.code) : String(error);
      }
      assertResult(
        unavailableCode === 'ERR_UNAVAILABLE',
        `非 iOS 平台调用 getIosIdForVendorAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
      );
      throw new CaseConditionError(
        '该 API（getIosIdForVendorAsync）为 iOS 平台特有，HarmonyOS 不适用（已验证调用安全抛出 UnavailabilityError，不会崩溃）。'
      );
    }
    const value = await API.getIosIdForVendorAsync();
    if (value === null) throw new CaseConditionError('系统暂未返回 IDFV，解锁设备后可以重试。');
    assertResult(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value), 'IDFV 不符合 UUID 格式。');
    return 'IDFV 格式有效，长度：' + value.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 iOS（启动后解锁设备）。HarmonyOS 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对 iOS 厂商标识」。'}</Text>
        <Text>{'2. 在「执行结果」确认：HarmonyOS 显示「条件不满足」且无崩溃；iOS 核对 UUID 格式。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对 iOS 厂商标识'}>
        <ActionButton
          label={'核对 iOS 厂商标识'}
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
