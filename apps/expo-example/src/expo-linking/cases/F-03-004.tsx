import { Platform, Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "Android 打开系统应用管理设置界面。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError('sendIntent 仅 Android 提供。');
    await API.sendIntent('android.settings.APPLICATION_SETTINGS', []);
    return '已发出应用管理设置 Intent。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开 Android 应用管理设置」。"}</Text>
        <Text>{"2. 在系统界面核对应用管理页已打开，然后直接返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"打开 Android 应用管理设置"}>
        <ActionButton
          label={"打开 Android 应用管理设置"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === "success"} />
      </Panel>
    </>
  );
}
