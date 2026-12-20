import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { errorCode, requireMotion, motionSummary, withTimeout } from '../locationChecks';

const MOTION_UNAVAILABLE_CODES = new Set([
  'ERR_LOCATION_MOTION_UNAVAILABLE',
  'ERR_MOTION_ACTIVITY_UNAVAILABLE',
]);

const expected = "样本时间有效，每项活动有布尔 detected 和有效置信度。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireMotion();
    try {
      const sample = await withTimeout(
        API.getMotionActivityAsync(),
        30000,
        '30 秒内未收到运动活动识别事件。'
      );
      return motionSummary(sample);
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
        <Text>{"在权限用例授权运动识别，手持设备保持前台。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取当前运动活动」。"}</Text>
        <Text>{"2. 在安全位置走几步，等待首个活动样本。查看「执行结果」中的采样时间和活动分类。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取当前运动活动"}>
        <ActionButton
          label={"读取当前运动活动"}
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
