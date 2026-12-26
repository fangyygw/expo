import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 返回商店安装来源字符串（缺少 Google Play 服务时条件不满足）；iOS、HarmonyOS、Web 为不适用平台，调用安全抛出 ERR_UNAVAILABLE 后显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 API.getInstallReferrerAsync()`);
      if (Platform.OS !== 'android') {
        let unavailableCode = '';
        try {
          await API.getInstallReferrerAsync();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`2. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `非 Android 平台调用 getInstallReferrerAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `该 API（getInstallReferrerAsync）为 Android Google Play 平台特有，当前平台（${Platform.OS}）不适用（已验证调用安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }
      try {
        const referrer = await API.getInstallReferrerAsync();
        entries.push(`2. 实际返回值：${JSON.stringify(referrer)}（字符数：${typeof referrer === 'string' ? referrer.length : 'N/A'}）`);
        assertResult(typeof referrer === 'string', '安装来源不是字符串。');
        entries.push('✓ 返回类型为 string');
        return entries.join('\n');
      } catch (error) {
        if (
          typeof error === 'object' &&
          error &&
          'code' in error &&
          error.code === 'ERR_APPLICATION_INSTALL_REFERRER_UNAVAILABLE'
        ) {
          entries.push('⚠ 捕获 ERR_APPLICATION_INSTALL_REFERRER_UNAVAILABLE');
          throw new CaseConditionError('此 Android 设备或商店不支持 Install Referrer API。');
        }
        throw error;
      }
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 需支持 Install Referrer 的 Google Play 服务；iOS、HarmonyOS 与 Web 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取商店安装来源」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：Android 输出实际返回值（或缺少 Play 服务时条件不满足）；iOS、HarmonyOS、Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取商店安装来源'}>
        <ActionButton
          label={'读取商店安装来源'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLogBox logs={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual={false} />
      </Panel>
    </>
  );
}
