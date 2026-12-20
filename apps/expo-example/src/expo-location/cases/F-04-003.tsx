import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { errorCode, requireMotion, motionSummary, firstLocationEvent } from '../locationChecks';

const MOTION_UNAVAILABLE_CODES = new Set([
  'ERR_LOCATION_MOTION_UNAVAILABLE',
  'ERR_MOTION_ACTIVITY_UNAVAILABLE',
]);

const expected = "收到至少一个有效事件，字段符合对应的样本契约。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireMotion();
    try {
      return motionSummary(
        await firstLocationEvent((event, fail) => API.watchMotionActivityAsync(event, fail))
      );
    } catch (err) {
      const code = errorCode(err);
      if (code && MOTION_UNAVAILABLE_CODES.has(code)) {
        throw new CaseConditionError(`当前设备不支持运动活动识别传感器（${code}）。`);
      }
      throw err;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用配备相关传感器的设备，在对应权限用例完成授权。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「订阅运动活动」。在安全处缓慢走动或转动设备。"}</Text>
        <Text>{"2. 查看「执行结果」中的首个有效样本。程序拿到数据后自动退订。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"订阅运动活动"}>
        <ActionButton
          label={"订阅运动活动"}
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
