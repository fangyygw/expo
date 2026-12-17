import { Text } from 'react-native';
import * as API from 'expo-screen-capture';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "保护标签释放后系统截图能显示测试页标题。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.isAvailableAsync())) throw new CaseConditionError('当前平台没有截图保护。');
    const key = 'expo-demo-capture-release';
    await API.preventScreenCaptureAsync(key);
    await API.allowScreenCaptureAsync(key);
    return '已执行当前用例标签的保护与解除，待核对系统截图。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用装有截图检测模块的移动测试包。 如果挂有其他保护标签，先退出对应场景。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「验证恢复截图」。程序设置并立即释放此用例独有的保护标签。"}</Text>
        <Text>{"2. 使用系统截图操作。打开截图预览，核对页面上的「验证恢复截图」标题能否看到。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"验证恢复截图"}>
        <ActionButton
          label={"验证恢复截图"}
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
