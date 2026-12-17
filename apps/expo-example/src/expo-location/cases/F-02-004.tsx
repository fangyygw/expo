import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireLocation } from '../locationChecks';

const expected = "返回至少一条带可读地址字段的结果。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    const results = await API.reverseGeocodeAsync({ latitude: 51.5237, longitude: -0.1585 });
    const match = results.find((item) => item.city || item.region || item.street);
    assertResult(match, '没有返回可读的地址字段。');
    return JSON.stringify({ city: match.city, region: match.region, street: match.street, isoCountryCode: match.isoCountryCode });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。 需要系统地理编码服务。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「解析伦敦示例坐标」，传入纬度 51.5237 和经度 -0.1585。"}</Text>
        <Text>{"2. 在「执行结果」核对首个可读的城市、行政区或街道。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"解析伦敦示例坐标"}>
        <ActionButton
          label={"解析伦敦示例坐标"}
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
