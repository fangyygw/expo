import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireLocation } from '../locationChecks';

const expected = "至少有一处坐标位于伦敦范围内。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    const places = await API.geocodeAsync('221B Baker Street, London');
    assertResult(Array.isArray(places) && places.some(({ latitude, longitude }) => latitude > 51.3 && latitude < 51.8 && longitude > -0.6 && longitude < 0.4), '结果未找到伦敦示例地址。');
    return '返回地点数量：' + places.length + '；匹配伦敦范围。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。 需要系统地理编码服务。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「解析伦敦示例地址」，传入 221B Baker Street, London。"}</Text>
        <Text>{"2. 查看「执行结果」中的结果数和城市范围判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"解析伦敦示例地址"}>
        <ActionButton
          label={"解析伦敦示例地址"}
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
