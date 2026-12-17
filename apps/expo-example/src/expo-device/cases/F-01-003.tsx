import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "Android 功能列表非空且每项是非空字符串，iOS 和 Web 返回空数组。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (String(Platform.OS) === 'harmony') {
      throw new CaseConditionError('当前鸿蒙实现只有单项 SystemCapability 查询，没有功能列表接口。');
    }
    const names = await Device.getPlatformFeaturesAsync();
    assertResult(Array.isArray(names) && names.every((name) => typeof name === 'string' && name.trim()), '清单中有无效名称。');
    assertResult(Platform.OS === 'android' ? names.length > 0 : names.length === 0, '平台返回的功能条数不符。');
    return '功能总数：' + names.length + '\n示例：' + names.slice(0, 3).join(', ');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"Android 提供系统功能清单，iOS 和 Web 返回空数组。鸿蒙暂未提供清单。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「列出系统功能」。"}</Text>
        <Text>{"2. 在「执行结果」核对条数及前三个功能名称。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"列出系统功能"}>
        <ActionButton
          label={"列出系统功能"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
