import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireLocation, fixSummary } from '../locationChecks';

const expected = "允许返回 null；非空样本坐标及时间有效，60 秒过滤结果满足 maxAge。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    const initial = await API.getLastKnownPositionAsync();
    const cutoff = Date.now();
    const recent = await API.getLastKnownPositionAsync({ maxAge: 60000 });
    if (recent) assertResult(recent.timestamp >= cutoff - 60000, '筛选后返回了过期的缓存样本。');
    return '默认：' + (initial ? fixSummary(initial) : 'null') + '\n最多 60 秒：' + (recent ? fixSummary(recent) : 'null');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「查询最近一次定位」，程序依次读取默认缓存与最近 60 秒的缓存。"}</Text>
        <Text>{"2. 查看「执行结果」。如果首次没有缓存，可先运行「获取当前定位」再回来复测。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"查询最近一次定位"}>
        <ActionButton
          label={"查询最近一次定位"}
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
