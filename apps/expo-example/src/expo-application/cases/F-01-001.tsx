import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '应用标识、版本、构建号分别与工程配置一致，应用名称为非空字符串。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') {
      throw new CaseConditionError('Web 平台无原生应用标识与构建号。');
    }
    const config = require('../../../app.json').expo;
    const os = String(Platform.OS);
    const expectedId =
      os === 'ios'
        ? config.ios?.bundleIdentifier
        : os === 'android'
          ? config.android?.package
          : config.harmony?.bundleName;
    const expectedBuild =
      os === 'ios'
        ? String(config.ios?.buildNumber ?? '1')
        : os === 'android'
          ? String(config.android?.versionCode ?? 1)
          : String(config.harmony?.versionCode);
    const { applicationId, nativeApplicationVersion, nativeBuildVersion, applicationName } = API;
    assertResult(
      applicationId === expectedId,
      `应用标识与构建配置不符：实际=${String(applicationId)}，预期=${String(expectedId)}`
    );
    assertResult(
      nativeApplicationVersion === config.version,
      `应用版本与配置不符：实际=${String(nativeApplicationVersion)}，预期=${config.version}`
    );
    assertResult(
      nativeBuildVersion === expectedBuild,
      `构建号与配置不符：实际=${String(nativeBuildVersion)}，预期=${expectedBuild}`
    );
    assertResult(
      typeof applicationName === 'string' && applicationName.trim().length > 0,
      `没有返回有效的应用名称：实际=${String(applicationName)}`
    );
    return [
      `applicationId: ${applicationId}（预期: ${String(expectedId)}）`,
      `nativeApplicationVersion: ${nativeApplicationVersion}（预期: ${config.version}）`,
      `nativeBuildVersion: ${nativeBuildVersion}（预期: ${expectedBuild}）`,
      `applicationName: ${applicationName}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用当前工程构建的示例应用。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对应用标识和版本」。'}</Text>
        <Text>{'2. 在「执行结果」核对 applicationId、nativeApplicationVersion、nativeBuildVersion 与 app.json 配置一致，并确认 applicationName 非空。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'核对应用标识和版本'}>
        <ActionButton
          label={'核对应用标识和版本'}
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
