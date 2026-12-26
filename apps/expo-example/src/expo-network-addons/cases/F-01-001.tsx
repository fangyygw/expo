import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-network-addons';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const harmonyAPI = API as unknown as typeof import('expo-network-addons/src/index.harmony');
const expected = 'HTTP 为 200，实际编码与预期一致，并返回非零字节数。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [address, setAddress] = useState('');
  const [target, setTarget] = useState('gzip');

  async function verify() {
    if (typeof harmonyAPI.inspectEncodingAsync !== 'function') {
      throw new CaseConditionError(
        `当前平台（${Platform.OS}）未暴露 JS 探测函数 inspectEncodingAsync：Android / iOS 的 expo-network-addons 通过原生网络栈（OkHttp/Cronet Brotli）透明生效，不提供独立 JS 方法；HarmonyOS 版本提供该探测接口。`
      );
    }
    let url: URL;
    try {
      url = new URL(address.trim());
    } catch {
      throw new CaseConditionError('请先填写有效的 HTTPS 测试地址（例如 https://example.com）。');
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
      throw new CaseConditionError('仅接受无凭据、无查询参数且无片段的 HTTPS 测试地址。');
    }
    const encoding = target.trim().toLowerCase();
    if (!['identity', 'br', 'gzip', 'deflate'].includes(encoding)) {
      throw new CaseConditionError('预期编码应为 identity、br、gzip 或 deflate。');
    }

    assertResult(
      typeof harmonyAPI.inspectEncodingAsync === 'function',
      '模块入口未导出 inspectEncodingAsync。'
    );
    const result = await harmonyAPI.inspectEncodingAsync(url.href);
    const actual = (result.encoding || '').trim().toLowerCase() || 'identity';
    assertResult(
      result.status === 200 &&
        actual === encoding &&
        Number.isSafeInteger(result.size) &&
        result.size > 0,
      '响应与预期不符：' + JSON.stringify({ ...result, encoding: actual })
    );
    return [
      `1. 请求地址：${url.href}`,
      `2. HTTP 状态码：${result.status}`,
      `3. Content-Encoding：${actual}（预期：${encoding}）`,
      `4. 响应体大小：${result.size} 字节`,
      `原始返回：${JSON.stringify({ ...result, encoding: actual })}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {
            'Android / iOS 上 expo-network-addons 为编译期原生网络栈插件（JS 层无探测函数，显示条件不满足）；HarmonyOS 上需保持网络连通并填写返回 HTTP 200 的 HTTPS 地址及预期 Content-Encoding。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>
          {
            '1. 填写「HTTPS 测试地址」和「预期编码」（identity / br / gzip / deflate，服务端不压缩时填 identity）。'
          }
        </Text>
        <Text>
          {
            '2. 点击「检查测试服务的响应编码」，程序向该地址发送一次带 Accept-Encoding: br, gzip, deflate 的 GET 请求。'
          }
        </Text>
        <Text>{'3. 核对「执行结果」中的状态码、响应编码和返回字节数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="检查测试服务的响应编码">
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
          label="检查测试服务的响应编码"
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
