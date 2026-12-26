import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 与 HarmonyOS 返回正安全整数内存上限（或 MAX_SAFE_INTEGER 表示无硬上限），且 totalMemory 为正安全整数；iOS 与 Web 验证 getMaxMemoryAsync() 抛出 ERR_UNAVAILABLE 后显示条件不满足。';

function formatBytes(bytes: number): string {
  if (bytes === Number.MAX_SAFE_INTEGER) {
    return `${bytes} B（无硬上限 / MAX_SAFE_INTEGER）`;
  }
  const gib = bytes / (1024 * 1024 * 1024);
  if (gib >= 1) {
    return `${bytes} B（约 ${gib.toFixed(2)} GiB）`;
  }
  const mib = bytes / (1024 * 1024);
  return `${bytes} B（约 ${mib.toFixed(1)} MiB）`;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，读取 Device.totalMemory`);
      if (Platform.OS === 'ios' || Platform.OS === 'web') {
        if (Platform.OS === 'ios') {
          const total = Device.totalMemory;
          entries.push(`2. iOS totalMemory：${total !== null ? formatBytes(total) : String(total)}`);
          assertResult(
            total !== null && Number.isSafeInteger(total) && total > 0,
            `iOS totalMemory 无效：${String(total)}`
          );
          entries.push('✓ iOS totalMemory 为正安全整数');
        } else {
          entries.push(`2. Web totalMemory：${Device.totalMemory !== null ? formatBytes(Device.totalMemory) : 'null'}`);
        }
        entries.push('3. 调用 Device.getMaxMemoryAsync() 验证不可用错误处理');
        let unavailableCode = '';
        try {
          await Device.getMaxMemoryAsync();
        } catch (error) {
          unavailableCode =
            typeof error === 'object' && error && 'code' in error
              ? String(error.code)
              : String(error);
        }
        entries.push(`4. 捕获错误码：${unavailableCode || '未抛错'}`);
        assertResult(
          unavailableCode === 'ERR_UNAVAILABLE',
          `平台 ${Platform.OS} 调用 getMaxMemoryAsync 预期抛出 ERR_UNAVAILABLE，实际=${unavailableCode || '未抛错'}`
        );
        entries.push('✓ 确认安全抛出 ERR_UNAVAILABLE（未崩溃）');
        throw new CaseConditionError(
          `当前平台（${Platform.OS}）不适用：未提供进程内存上限接口 getMaxMemoryAsync()（已验证安全抛出 ERR_UNAVAILABLE，不会崩溃）。`
        );
      }

      const total = Device.totalMemory;
      entries.push(`2. totalMemory：${total !== null ? formatBytes(total) : String(total)}`);
      assertResult(total !== undefined, 'totalMemory 不能为 undefined（应为 number | null）。');
      assertResult(
        total !== null && Number.isSafeInteger(total) && total > 0,
        `系统总内存 totalMemory 无效：${String(total)}`
      );
      entries.push(
        `✓ totalMemory 为正安全整数（1024 整数倍：${total % 1024 === 0 ? '是' : '否'}）`
      );

      entries.push('3. 调用 Device.getMaxMemoryAsync()');
      const limit = await Device.getMaxMemoryAsync();
      entries.push(`4. getMaxMemoryAsync()：${formatBytes(limit)}`);
      assertResult(Number.isSafeInteger(limit) && limit > 0, `内存上限无效：${String(limit)}`);
      entries.push('✓ getMaxMemoryAsync() 返回正安全整数');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 或支持 HiDebug 能力的 HarmonyOS 设备；iOS 与 Web 不提供 getMaxMemoryAsync()（iOS 仍会先行校验 totalMemory > 0）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取应用内存上限」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」核对：Android/HarmonyOS 显示应用内存上限与系统总内存；iOS/Web 捕获 ERR_UNAVAILABLE 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'读取应用内存上限'}>
        <ActionButton
          label={'读取应用内存上限'}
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
