import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { requireLocation, fixSummary } from '../locationChecks';

const expected = "两次均返回坐标范围合法且时间戳有效的定位样本。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    const defaults = await API.getCurrentPositionAsync();
    const balanced = await API.getCurrentPositionAsync({ accuracy: API.Accuracy.Balanced });
    return '默认：' + fixSummary(defaults) + '\nBalanced：' + fixSummary(balanced);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。 室外测试更容易取得定位。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「获取当前定位」，等待程序依次使用默认配置和 Balanced 精度。"}</Text>
        <Text>{"2. 在「执行结果」核对两个样本的精度和采样时间。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"获取当前定位"}>
        <ActionButton
          label={"获取当前定位"}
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
