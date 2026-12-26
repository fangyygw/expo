import * as MailComposer from 'expo-mail-composer';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'getClients 返回客户端数组，每项包含 label 字符串以及可选 url/packageName，且与 isAvailableAsync 结果一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const available = await MailComposer.isAvailableAsync();
    const clients = MailComposer.getClients();
    assertResult(Array.isArray(clients), 'getClients 应返回数组');
    for (const client of clients) {
      assertResult(typeof client.label === 'string' && client.label.length > 0, '客户端条目缺少 label');
      assertResult(
        client.url === undefined || typeof client.url === 'string',
        '客户端 url 字段类型异常'
      );
      assertResult(
        client.packageName === undefined || typeof client.packageName === 'string',
        '客户端 packageName 字段类型异常'
      );
    }
    if (clients.length > 0) {
      assertResult(available, '返回了邮件客户端列表，但 isAvailableAsync 为 false');
    }
    const summary = clients
      .map((c) => `${c.label}${c.url ? ` (${c.url})` : c.packageName ? ` (${c.packageName})` : ''}`)
      .join('、');
    return `isAvailableAsync=${available} | 客户端数=${clients.length}${summary ? ` | 列表：${summary}` : ''}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'在已安装示例应用的 iOS、Android 或 HarmonyOS 设备上运行。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「查询邮件客户端」。'}</Text>
        <Text>{'2. 在 Result 中查看返回的客户端数量、名称及协议/包名信息。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="枚举设备已安装邮件客户端">
        <ActionButton
          label="查询邮件客户端"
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
