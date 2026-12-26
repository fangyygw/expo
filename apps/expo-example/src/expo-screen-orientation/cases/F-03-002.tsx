import { Platform, Text } from 'react-native';
import * as API from 'expo-screen-orientation';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "Android / HarmonyOS 返回整数策略；iOS 返回方向数组；Web 按平台格式读取。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const info = await API.getPlatformOrientationLockAsync();
    if (Platform.OS === 'android' || String(Platform.OS) === 'harmony') {
      assertResult(Number.isInteger(info.screenOrientationConstantAndroid), '缺少整数方向策略。');
    } else if (Platform.OS === 'ios') {
      assertResult(Array.isArray(info.screenOrientationArrayIOS), '缺少 iOS 方向数组策略。');
    }
    return JSON.stringify(info);
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用支持方向锁定的移动设备。在系统设置打开自动旋转后测试。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取平台方向策略」。"}</Text>
        <Text>{"2. 查看「执行结果」中的平台策略对象（Android / HarmonyOS 为整数字段，iOS 为数组字段）。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取平台方向策略"}>
        <ActionButton
          label={"读取平台方向策略"}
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
