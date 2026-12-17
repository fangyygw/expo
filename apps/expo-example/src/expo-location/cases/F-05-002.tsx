import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checkTaskLifecycle } from '../locationChecks';

const expected = "通过注册状态确认任务已启动。本页创建的任务最后会清理。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return checkTaskLifecycle('location', false);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。 需要后台授权。先停止原手动点测里的同名任务。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「启动后检查注册 · 后台定位」。如果任务已在运行，先到后台定位场景停止它。"}</Text>
        <Text>{"2. 查看「执行结果」中对应任务的状态。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"启动后检查注册 · 后台定位"}>
        <ActionButton
          label={"启动后检查注册 · 后台定位"}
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
