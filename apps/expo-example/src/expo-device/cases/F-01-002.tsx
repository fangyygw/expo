import { Platform, Text } from 'react-native';
import * as Device from 'expo-device';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回正的安全整数，或用 MAX_SAFE_INTEGER 表示无限制。鸿蒙 totalMemory 为正且按字节表示。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android' && String(Platform.OS) !== 'harmony') {
      throw new CaseConditionError('当前平台没有应用内存上限接口。');
    }
    if (String(Platform.OS) === 'harmony' && Device.totalMemory === null) {
      throw new CaseConditionError('鸿蒙设备未提供 HiDebug 内存能力。');
    }
    const limit = await Device.getMaxMemoryAsync();
    assertResult(Number.isSafeInteger(limit) && limit > 0, '内存上限无效：' + limit);
    if (String(Platform.OS) === 'harmony') {
      const total = Device.totalMemory;
      assertResult(total !== null && Number.isSafeInteger(total) && total > 0 && total % 1024 === 0, '系统总内存字节数错误。');
    }
    return '应用内存上限：' + limit + ' B；系统总内存：' + Device.totalMemory + ' B';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"Android 或支持 HiDebug 的鸿蒙设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取应用内存上限」。"}</Text>
        <Text>{"2. 在「执行结果」核对字节上限和 totalMemory。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取应用内存上限"}>
        <ActionButton
          label={"读取应用内存上限"}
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
