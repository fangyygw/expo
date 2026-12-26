import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLogBox } from '../StepLog';

const expected =
  'iOS、Android 与 HarmonyOS 的 applicationId、nativeApplicationVersion、nativeBuildVersion 与 app.json 对应配置一致，applicationName 为非空字符串；Web 显示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [logs, setLogs] = useState<string[]>([]);

  async function verify() {
    const entries: string[] = [];
    setLogs([]);
    try {
      const os = String(Platform.OS);
      entries.push(`1. 当前平台：${os}`);
      if (os === 'web') {
        entries.push('⚠ Web 平台无原生应用标识、版本与构建号');
        throw new CaseConditionError('当前平台（web）不适用：Web 无原生应用标识与构建号。');
      }
      const config = require('../../../app.json').expo;
      let expectedId: string | undefined;
      let expectedBuild: string | undefined;
      switch (os) {
        case 'ios':
          expectedId = config.ios?.bundleIdentifier;
          expectedBuild = String(config.ios?.buildNumber ?? '1');
          break;
        case 'android':
          expectedId = config.android?.package;
          expectedBuild = String(config.android?.versionCode ?? 1);
          break;
        case 'harmony':
          expectedId = config.harmony?.bundleName;
          expectedBuild = String(config.harmony?.versionCode);
          break;
        default:
          throw new CaseConditionError(`当前平台（${os}）未配置预期应用标识映射。`);
      }
      const { applicationId, nativeApplicationVersion, nativeBuildVersion, applicationName } = API;
      entries.push(`2. 读取配置期望：id=${String(expectedId)}, version=${String(config.version)}, build=${String(expectedBuild)}`);
      entries.push(`3. 实际返回值：applicationId=${String(applicationId)}, nativeApplicationVersion=${String(nativeApplicationVersion)}, nativeBuildVersion=${String(nativeBuildVersion)}, applicationName=${String(applicationName)}`);

      assertResult(
        applicationId === expectedId,
        `应用标识与构建配置不符：实际=${String(applicationId)}，预期=${String(expectedId)}`
      );
      entries.push(`✓ applicationId 一致：${applicationId}`);

      assertResult(
        nativeApplicationVersion === config.version,
        `应用版本与配置不符：实际=${String(nativeApplicationVersion)}，预期=${config.version}`
      );
      entries.push(`✓ nativeApplicationVersion 一致：${nativeApplicationVersion}`);

      assertResult(
        nativeBuildVersion === expectedBuild,
        `构建号与配置不符：实际=${String(nativeBuildVersion)}，预期=${expectedBuild}`
      );
      entries.push(`✓ nativeBuildVersion 一致：${nativeBuildVersion}`);

      assertResult(
        typeof applicationName === 'string' && applicationName.trim().length > 0,
        `没有返回有效的应用名称：实际=${String(applicationName)}`
      );
      entries.push(`✓ applicationName 非空：${applicationName}`);
      return entries.join('\n');
    } finally {
      setLogs([...entries]);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用当前工程在 iOS、Android 或 HarmonyOS 构建的示例应用（Web 无原生应用标识与构建号）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对应用标识和版本」。'}</Text>
        <Text>{'2. 在「执行步骤日志」与「执行结果」核对 applicationId、nativeApplicationVersion、nativeBuildVersion 与 app.json 对应平台配置一致，并确认 applicationName 非空。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对应用标识和版本'}>
        <ActionButton
          label={'核对应用标识和版本'}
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
