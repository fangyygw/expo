import { checks, execute } from '../../validation/checks';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "明文地址被拒绝，远程句柄初始化时没有开启事务，关闭后句柄不能再使用。";

export default function TestCase() {
  const { run, state } = useCaseResult();

  async function test() {
    return execute(checks['expo-sqlite']![4]!);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"三端通用说明：HarmonyOS 支持 Hrana HTTP 远程模式（remoteOnly: true）；iOS/Android 需在原生构建启用 expo.sqlite.useLibSQL 编译项，否则本用例会自动报告「条件不满足」。使用保留域名，仅检查初始化和关闭，不发起外部网络请求。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「运行libSQL 连接边界」。程序自动依次尝试 http://example.invalid 和 libsql://example.invalid，关闭后再次检查事务状态。\n2. 在「执行结果」核对断言是否通过。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="运行libSQL 连接边界">
        <ActionButton
          label="运行libSQL 连接边界"
          disabled={state.phase === 'running'}
          onPress={() => void run(test)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
