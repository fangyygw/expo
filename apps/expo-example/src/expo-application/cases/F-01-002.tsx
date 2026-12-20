import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'Android 返回字符串（缺少 Play 服务时条件不满足）；HarmonyOS/iOS/Web 为平台特有 API，直接显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') {
      let unavailableCode = '';
      try {
        await API.getInstallReferrerAsync();
      } catch (error) {
        unavailableCode = typeof error === 'object' && error && 'code' in error ? String(error.code) : String(error);
      }
      assertResult(
        unavailableCode === 'ERR_UNAVAILABLE',
        `非 Android 平台调用 getInstallReferrerAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
      );
      throw new CaseConditionError(
        '该 API（getInstallReferrerAsync）为 Android Google Play 平台特有，HarmonyOS 不适用（已验证调用安全抛出 UnavailabilityError，不会崩溃）。'
      );
    }
    try {
      const referrer = await API.getInstallReferrerAsync();
      assertResult(typeof referrer === 'string', '安装来源不是字符串。');
      return '返回字符串，字符数：' + referrer.length;
    } catch (error) {
      if (typeof error === 'object' && error && 'code' in error && error.code === 'ERR_APPLICATION_INSTALL_REFERRER_UNAVAILABLE') {
        throw new CaseConditionError('此设备或商店不支持 Install Referrer API。');
      }
      throw error;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅 Android（需支持 Install Referrer 的 Google Play 服务）。HarmonyOS 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取商店安装来源」。'}</Text>
        <Text>{'2. 在「执行结果」确认：HarmonyOS 显示「条件不满足」且无崩溃；Android 显示返回字符串长度。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取商店安装来源'}>
        <ActionButton
          label={'读取商店安装来源'}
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
