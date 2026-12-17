import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "非空值符合 UUID 格式；返回 null 时提示重试条件。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'ios') throw new CaseConditionError('仅 iOS 提供 IDFV。');
    const value = await API.getIosIdForVendorAsync();
    if (value === null) throw new CaseConditionError('系统暂未返回 IDFV，解锁设备后可以重试。');
    assertResult(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value), 'IDFV 不符合 UUID 格式。');
    return 'IDFV 格式有效，长度：' + value.length;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 iOS，启动后解锁设备。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对 iOS 厂商标识」。"}</Text>
        <Text>{"2. 在「执行结果」核对 UUID 格式；若系统暂时返回 null，在解锁后重试。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对 iOS 厂商标识"}>
        <ActionButton
          label={"核对 iOS 厂商标识"}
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
