import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android 返回稳定的十六进制字符串；HarmonyOS/iOS/Web 为 Android 特有 API，直接显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      let unavailableCode = '';
      try {
        API.getAndroidId();
      } catch (error) {
        unavailableCode = typeof error === 'object' && error && 'code' in error ? String(error.code) : String(error);
      }
      assertResult(
        unavailableCode === 'ERR_UNAVAILABLE',
        `非 Android 平台调用 getAndroidId 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
      );
      throw new CaseConditionError(
        '该 API（getAndroidId）为 Android 平台特有，HarmonyOS 不适用（已验证调用安全抛出 UnavailabilityError，不会崩溃）。'
      );
    }
    const first = API.getAndroidId();
    const second = API.getAndroidId();
    assertResult(/^[0-9a-f]+$/i.test(first) && first === second, 'Android ID 格式或稳定性异常。');
    return '格式：十六进制；长度：' + first.length + '；两次读取一致。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 Android（用同一测试包和用户执行）。HarmonyOS 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对 Android 安装标识」。'}</Text>
        <Text>{'2. 在「执行结果」确认：HarmonyOS 显示「条件不满足」且无崩溃；Android 两次读取一致。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对 Android 安装标识'}>
        <ActionButton
          label={'核对 Android 安装标识'}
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
