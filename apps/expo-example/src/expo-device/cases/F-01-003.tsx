import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'Android 返回包含有效非空功能名的系统功能清单（兼容 OpenGL ES 等可空 FeatureInfo.name 项）；iOS、HarmonyOS 与 Web 验证降级返回空数组 [] 后显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      entries.push(`1. 当前平台：${Platform.OS}，调用 Device.getPlatformFeaturesAsync()`);
      const names = await Device.getPlatformFeaturesAsync();
      if (Platform.OS !== 'android') {
        entries.push(`2. 实际返回值：${JSON.stringify(names)}`);
        assertResult(
          Array.isArray(names) && names.length === 0,
          `非 Android 平台（${Platform.OS}）调用 getPlatformFeaturesAsync 预期返回空数组 []，实际=${JSON.stringify(names)}`
        );
        entries.push('✓ 确认安全返回空数组 []（未崩溃）');
        throw new CaseConditionError(
          `该 API（getPlatformFeaturesAsync）为 Android 平台特有，当前平台（${Platform.OS}）不适用（已验证调用安全返回 []，不会崩溃；如需在 HarmonyOS 查询单项 SystemCapability，请使用 hasPlatformFeatureAsync）。`
        );
      }

      assertResult(Array.isArray(names), `返回值不是数组：${typeof names}`);
      assertResult(
        names.every((n) => n === null || typeof n === 'string'),
        '清单中包含既非 string 也非 null 的元素。'
      );
      const validNames = names.filter(
        (n): n is string => typeof n === 'string' && n.trim().length > 0
      );
      const nullCount = names.length - validNames.length;
      entries.push(`2. 清单总数：${names.length}（有效名称：${validNames.length}，空/null 项：${nullCount}）`);
      entries.push(`3. 示例功能：${validNames.slice(0, 5).join(', ')}`);
      assertResult(validNames.length > 0, 'Android 系统功能清单未包含任何有效功能名称。');
      entries.push('✓ 数组元素均为 string | null，且包含有效非空功能名称');
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'Android 提供全量系统功能清单（OpenGL ES 特性条目的 name 可能为 null）；iOS、HarmonyOS 与 Web 属于不适用平台。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「列出系统功能」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」确认：Android 显示总数、有效数与示例名称；iOS、HarmonyOS、Web 确认返回 [] 并显示「条件不满足」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'列出系统功能'}>
        <ActionButton
          label={'列出系统功能'}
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
