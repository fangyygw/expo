import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { labRoute } from '../routerLab';

const expected = "点击链接后看到目标测试路由，系统返回能回到本用例。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return '请使用本页的 Link 打开测试路由，观察目标路径后返回。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用独立 Expo Router 测试应用。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「打开声明式链接目标」，核对目标路径。"}</Text>
        <Text>{"2. 使用系统返回，再点「跟随声明式测试链接」记录人工审核。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"跟随声明式测试链接"}>
        <API.Link href={labRoute('link', 'navigate')}>打开声明式链接目标</API.Link>
        <ActionButton
          label={"跟随声明式测试链接"}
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
