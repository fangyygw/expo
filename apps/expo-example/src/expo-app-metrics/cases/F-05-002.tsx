import AppMetrics, {
  type NetworkRequestCompletedEvent,
  type NetworkRequestStartedEvent,
} from 'expo-app-metrics';
import { fetch as expoFetch } from 'expo/fetch';
import { useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics, testUrl } from '../metricsChecks';

const expected =
  '通过 expo/fetch 发起 GET 请求时，原生 NetworkRequestObserver 捕获配对的 requestStarted 与 requestCompleted（完整 URL、状态码、非负耗时及字节数）。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [address, setAddress] = useState('https://example.com');

  async function verify() {
    requireNativeMetrics();
    const url = testUrl(address);
    const observer = new AppMetrics.NetworkRequestObserver({
      hosts: [url.hostname],
      methods: ['GET'],
    });
    const startedList: NetworkRequestStartedEvent[] = [];
    const completedList: NetworkRequestCompletedEvent[] = [];
    const startSub = observer.addListener('requestStarted', (event) => startedList.push(event));
    const endSub = observer.addListener('requestCompleted', (event) => completedList.push(event));
    try {
      const response = await expoFetch(url.href, { method: 'GET' });
      await response.arrayBuffer();
      for (let tick = 0; tick < 20 && completedList.length === 0; tick++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      const started = startedList.find(
        (event) => event.method === 'GET' && new URL(event.url).hostname === url.hostname
      );
      assertResult(started !== undefined, '未捕获到 expo/fetch 的 requestStarted 事件。');
      const ended = completedList.find((event) => event.id === started.id);
      assertResult(ended !== undefined, '未捕获到配对的 requestCompleted 事件。');
      assertResult(
        ended.url.includes(url.pathname),
        `返回 URL 未保留路径：${ended.url}`
      );
      assertResult(
        ended.statusCode === response.status,
        `状态码不符：event=${String(ended.statusCode)} vs response=${response.status}`
      );
      assertResult(
        Number.isFinite(ended.totalDuration) && ended.totalDuration >= 0,
        `耗时异常：${String(ended.totalDuration)}`
      );
      assertResult(
        ended.responseBytesReceived === null || ended.responseBytesReceived > 0,
        `响应字节数异常：${String(ended.responseBytesReceived)}`
      );
      return [
        `id=${ended.id}`,
        `url=${ended.url}`,
        `HTTP ${String(ended.statusCode)} · protocol=${String(ended.networkProtocol)}`,
        `bytes(req=${String(ended.requestBytesSent)}, res=${String(ended.responseBytesReceived)})`,
        `duration=${ended.totalDuration.toFixed(3)} s · redirects=${ended.redirects.length}`,
      ].join('\n');
    } finally {
      startSub.remove();
      endSub.remove();
      observer.release();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'设备需可访问测试 HTTPS 地址（默认 https://example.com，可替换为内网/自建 HTTPS 地址）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 确认或修改「HTTPS 测试地址」。'}</Text>
        <Text>{'2. 点击「验证 expo/fetch 原生观察」，查看「执行结果」中的配对 ID、完整 URL、协议、耗时与字节数。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证 expo/fetch 原生观察">
        <Field
          label="HTTPS 测试地址"
          autoCapitalize="none"
          value={address}
          onChangeText={setAddress}
          editable={state.phase !== 'running'}
        />
        <ActionButton
          label="验证 expo/fetch 原生观察"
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
