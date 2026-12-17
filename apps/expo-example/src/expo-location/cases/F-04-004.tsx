import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { requireLocation, checkLocationRemoval } from '../locationChecks';

const expected = "退订前至少收到一个位置，退订后观察期内无新增回调。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    return checkLocationRemoval();
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「结束位置订阅」。程序等待首个定位样本后移除订阅。"}</Text>
        <Text>{"2. 在接下来的 5 秒内继续缓慢移动。查看「执行结果」中的退订后回调次数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"结束位置订阅"}>
        <ActionButton
          label={"结束位置订阅"}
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
