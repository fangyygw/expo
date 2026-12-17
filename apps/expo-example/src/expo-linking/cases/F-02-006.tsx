import { Platform, Text } from 'react-native';
import * as API from 'expo-linking';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "清除前应有深链，清除后缓存读取为 null。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS === 'web') throw new CaseConditionError('Web 不能清除当前浏览器地址。');
    const before = API.getLinkingURL();
    if (!before) throw new CaseConditionError('请先通过本 Demo 的 expoexample:/// 深链重新进入应用。');
    API.clearInitialURL();
    assertResult(API.getLinkingURL() === null, '清除以后缓存仍有深链。');
    return '原缓存存在，清除后：null';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"运行包含 expoexample scheme 的独立 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「清除缓存启动地址」，程序调用 clearInitialURL。"}</Text>
        <Text>{"2. 在「执行结果」核对返回。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"清除缓存启动地址"}>
        <ActionButton
          label={"清除缓存启动地址"}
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
