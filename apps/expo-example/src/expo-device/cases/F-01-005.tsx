import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 返回布尔值并与系统未知应用安装开关一致；iOS、HarmonyOS、Web 为不适用平台，调用安全抛出 ERR_UNAVAILABLE 后显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 Device.isSideLoadingEnabledAsync()`);
      if (Platform.OS !== 'android') {
        let unavailableCode = '';
        try {
          await Device.isSideLoadingEnabledAsync();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`2. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `非 Android 平台调用 isSideLoadingEnabledAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `该 API（isSideLoadingEnabledAsync）为 Android 平台特有，当前平台（${Platform.OS}）不适用（已验证调用安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }
      let allowed: boolean;
      try {
        allowed = await Device.isSideLoadingEnabledAsync();
      } catch (error) {
        const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
        if (/REQUEST_INSTALL_PACKAGES|SecurityException/i.test(msg)) {
          throw new CaseConditionError(
            '当前 Android 宿主 AndroidManifest.xml 未声明 android.permission.REQUEST_INSTALL_PACKAGES 权限，无法读取未知来源安装开关。'
          );
        }
        throw error;
      }
      entries.push(`2. 实际返回值：${String(allowed)}（类型：${typeof allowed}）`);
      assertResult(typeof allowed === 'boolean', `返回值不是布尔值：${String(allowed)}`);
      entries.push(`✓ 系统当前允许此应用请求安装外部软件包：${String(allowed)}`);
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 需在清单声明 REQUEST_INSTALL_PACKAGES；iOS、HarmonyOS 与 Web 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取外部应用安装权限」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：Android 返回布尔值并与系统开关一致；iOS、HarmonyOS、Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取外部应用安装权限'}>
        <ActionButton
          label={'读取外部应用安装权限'}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLogBox logs={logs} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} manual={false} state={state} />
      </Panel>
    </>
  );
}
