import { Text } from 'react-native';
import * as API from 'expo-router';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "useTheme() 返回的 background 与 dark 字段与宿主 DefaultTheme 配置一致。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const theme = API.useTheme();
  async function verify() {
    assertResult(theme.colors.background === API.DefaultTheme.colors.background && theme.dark === API.DefaultTheme.dark, '读取的主题与宿主配置不一致。');
    return JSON.stringify({ background: theme.colors.background, dark: theme.dark });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用项目 Demo，从路由导航模块进入此用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取当前导航主题」。"}</Text>
        <Text>{"2. 查看「执行结果」中的路由状态或字段回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取当前导航主题"}>
        <ActionButton
          label={"读取当前导航主题"}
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
