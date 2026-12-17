import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "应用标识、版本、构建号分别与工程配置一致，应用名称为非空字符串。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) !== 'harmony') throw new CaseConditionError('该用例对照鸿蒙宿主配置。');
    const config = require('../../../app.json').expo;
    const { applicationId, nativeApplicationVersion, nativeBuildVersion, applicationName } = API;
    assertResult(applicationId === config.harmony.bundleName, '应用标识与构建配置不符。');
    assertResult(nativeApplicationVersion === config.version && nativeBuildVersion === String(config.harmony.versionCode), '版本或构建号与配置不符。');
    assertResult(typeof applicationName === 'string' && applicationName.trim(), '没有返回应用名称。');
    return JSON.stringify({ applicationId, nativeApplicationVersion, nativeBuildVersion, applicationName });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用当前工程构建的鸿蒙 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对应用标识和版本」。"}</Text>
        <Text>{"2. 在「执行结果」对照 app.json 中的鸿蒙 bundleName、version 与 versionCode，并查看应用名称。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对应用标识和版本"}>
        <ActionButton
          label={"核对应用标识和版本"}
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
