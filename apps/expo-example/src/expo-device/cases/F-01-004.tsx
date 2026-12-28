import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 与 iOS 返回实验性布尔值（Web 返回 false）；HarmonyOS 在 API 18+ 且已开通 AGC Device Security 安全检测服务与签名 Profile 的宿主上调用 safetyDetect.checkSysIntegrityOnLocal() 返回布尔值，否则（抛出 ERR_UNAVAILABLE）显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 Device.isRootedExperimentalAsync()`);
      let value: boolean;
      try {
        value = await Device.isRootedExperimentalAsync();
      } catch (error) {
        const code =
          typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
        const message = error instanceof Error ? error.message : String(error);
        entries.push(`2. 捕获异常 code=${code || '无'}，message=${message}`);
        if (code === 'ERR_UNAVAILABLE') {
          entries.push('⚠ 当前设备或宿主未满足安全检测能力条件（ERR_UNAVAILABLE）');
          throw new CaseConditionError(
            String(Platform.OS) === 'harmony'
              ? `HarmonyOS 本地系统完整性检测不可用（需 API 18+ 且在 AGC 开通 Device Security 安全检测服务并重签 Profile）：${message}`
              : `当前平台（${Platform.OS}）暂不支持实验性 Root/越狱检测能力（ERR_UNAVAILABLE）：${message}`
          );
        }
        throw error;
      }

      entries.push(`2. 实际返回值：${String(value)}（类型：${typeof value}）`);
      assertResult(typeof value === 'boolean', `返回值不是布尔值：${String(value)}`);
      assertResult(
        Platform.OS !== 'web' || value === false,
        `Web 平台预期固定返回 false，实际=${String(value)}`
      );
      entries.push(
        Platform.OS === 'web'
          ? '✓ Web 平台安全返回 false'
          : `✓ ${Platform.OS} 返回有效布尔值：${String(value)}`
      );
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'iOS、Android 与 Web 直接执行检测；HarmonyOS 需 API 18+ 且宿主已在 AGC 开通 Device Security 安全检测服务与签名 Profile，否则调用会抛出 ERR_UNAVAILABLE。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「查询实验性 Root 状态」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：支持平台返回布尔值（Web 为 false）；抛出 ERR_UNAVAILABLE 的平台显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'查询实验性 Root 状态'}>
        <ActionButton
          label={'查询实验性 Root 状态'}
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
