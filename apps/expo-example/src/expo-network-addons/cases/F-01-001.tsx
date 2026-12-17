import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-network-addons';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const harmonyAPI = API as unknown as typeof import('expo-network-addons/src/index.harmony');
const expected = "HTTP 为 200，实际编码与预期一致，并返回非零字节数。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [address, setAddress] = useState('');
  const [target, setTarget] = useState('gzip');
  async function verify() {
    if (String(Platform.OS) !== 'harmony') throw new CaseConditionError('该显式检查接口由鸿蒙版本提供。');
    let url: URL;
    try {
      url = new URL(address.trim());
    } catch {
      throw new CaseConditionError('填写一个有效的 HTTPS 测试地址。');
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new CaseConditionError('仅接受无凭据、查询参数和片段的 HTTPS 测试地址。');
    }
    const encoding = target.trim().toLowerCase();
    if (!['identity', 'br', 'gzip', 'deflate'].includes(encoding)) {
      throw new CaseConditionError('预期编码应为 identity、br、gzip 或 deflate。');
    }
    const result = await harmonyAPI.inspectEncodingAsync(url.href);
    const actual = result.encoding.trim().toLowerCase() || 'identity';
    assertResult(result.status === 200 && actual === encoding && Number.isSafeInteger(result.size) && result.size > 0, '响应与预期不符：' + JSON.stringify({ ...result, encoding: actual }));
    return JSON.stringify({ ...result, encoding: actual });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"使用鸿蒙测试包。准备自己有权调用的 HTTPS 测试地址，返回 200、小文件和已知的 Content-Encoding。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 填写「HTTPS 测试地址」和「预期编码」。服务端不压缩时填 identity。"}</Text>
        <Text>{"2. 点击「检查测试服务的响应编码」，程序向提供的地址发送一次 GET。"}</Text>
        <Text>{"3. 核对「执行结果」中的状态码、响应编码和返回字节数。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"检查测试服务的响应编码"}>
        <Field
          label="HTTPS 测试地址"
          value={address}
          editable={state.phase !== 'running'}
          onChangeText={setAddress}
        />
        <Field
          label="预期编码"
          value={target}
          editable={state.phase !== 'running'}
          onChangeText={setTarget}
        />
        <ActionButton
          label={"检查测试服务的响应编码"}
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
