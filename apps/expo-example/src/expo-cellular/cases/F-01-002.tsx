import { Platform, Text } from 'react-native';
import * as API from 'expo-cellular';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "运营商为非空字符串，无法获取时为 null。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('当前平台不提供此运营商字段。');
    }
    const value = await API.getCarrierNameAsync();
    assertResult(value === null || (typeof value === "string" && value.trim()), '运营商字段格式不符。');
    return value === null ? 'null（当前无可用值）' : '返回值：' + value;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙或 Android。准备一张已激活的 SIM 并选为默认数据卡。双卡场景可切换默认数据卡后复测。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取运营商名称」，在「执行结果」核对字段格式。"}</Text>
        <Text>{"2. 确认移除 SIM 或禁用蜂窝后再读时，设备允许返回 null。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取运营商名称"}>
        <ActionButton
          label={"读取运营商名称"}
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
