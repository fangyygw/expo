import { Platform, Text } from 'react-native';
import * as API from 'expo-application';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = "返回非空十六进制字符串，同一次执行两次读取相同。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (Platform.OS !== 'android') throw new CaseConditionError('仅 Android 提供 Android ID。');
    const first = API.getAndroidId();
    const second = API.getAndroidId();
    assertResult(/^[0-9a-f]+$/i.test(first) && first === second, 'Android ID 格式或稳定性异常。');
    return '格式：十六进制；长度：' + first.length + '；两次读取一致。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅 Android。用同一测试包和用户执行。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「核对 Android 安装标识」，程序连续读取两次。"}</Text>
        <Text>{"2. 在「执行结果」核对十六进制格式和是否一致。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"核对 Android 安装标识"}>
        <ActionButton
          label={"核对 Android 安装标识"}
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
