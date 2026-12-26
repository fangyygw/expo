import { Text } from 'react-native';
import * as API from 'expo-location';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { errorCode, requireLocation, headingSummary, withTimeout } from '../locationChecks';

const HEADING_UNAVAILABLE_CODES = new Set([
  'ERR_LOCATION_HEADING_UNAVAILABLE',
  'ERR_HEADING_UNAVAILABLE',
  'ERR_SENSOR_MANAGER_UNAVAILABLE',
]);

const HEADING_UNAVAILABLE_PATTERN =
  /heading.*(not available|unavailable)|orientation.*unavailable|朝向.*不可用|ERR_LOCATION_HEADING_UNAVAILABLE|ERR_HEADING_UNAVAILABLE|ERR_SENSOR_MANAGER_UNAVAILABLE/i;

const expected = "磁北以 0 到小于 360 度表示；真北不可用时允许 -1。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireLocation();
    try {
      const heading = await withTimeout(
        API.getHeadingAsync(),
        20000,
        '20 秒内未收到设备朝向传感器事件。'
      );
      return headingSummary(heading);
    } catch (err) {
      const code = errorCode(err);
      const reasonText =
        typeof err === 'string'
          ? err
          : err instanceof Error
            ? err.message
            : '';
      if (code && HEADING_UNAVAILABLE_CODES.has(code)) {
        throw new CaseConditionError(`当前设备不支持方向传感器（朝向能力不可用：${code}）。`);
      }
      if (reasonText && HEADING_UNAVAILABLE_PATTERN.test(reasonText)) {
        throw new CaseConditionError(`当前设备不支持方向传感器（朝向能力不可用：${reasonText}）。`);
      }
      throw err;
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用定位服务已开启的设备，在该 Demo 的前台权限页完成授权。 远离明显磁场干扰。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取设备朝向」，缓慢转动手机。"}</Text>
        <Text>{"2. 查看「执行结果」中的磁北与真北朝向。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取设备朝向"}>
        <ActionButton
          label={"读取设备朝向"}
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
