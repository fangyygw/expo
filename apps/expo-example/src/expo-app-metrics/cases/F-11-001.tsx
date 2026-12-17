import { useNetworkRequestObserver } from 'expo-app-metrics';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';

function Observation({ endpoint, settings }: { endpoint: string; settings: ReactNode }) {
  const host = new URL(endpoint).hostname;
  const { state, run } = useCaseResult();
  const controller = useRef<AbortController | null>(null);
  const started = useRef(new Set<string>());
  const last = useRef<{ id: string; status: number | null; elapsed: number } | null>(null);
  useNetworkRequestObserver({
    filter: { hosts: [host], methods: ['GET'] },
    onStarted(event) {
      if (controller.current && event.method === 'GET') started.current.add(event.id);
    },
    onCompleted(event) {
      if (controller.current && started.current.has(event.id))
        last.current = { id: event.id, status: event.statusCode, elapsed: event.totalDuration };
    },
  });
  useEffect(() => () => controller.current?.abort(), []);
  async function request() {
    const request = new AbortController();
    controller.current = request;
    const timer = setTimeout(() => request.abort(), 15000);
    started.current.clear();
    last.current = null;
    try {
      const response = await fetch(endpoint, { signal: request.signal, credentials: 'omit' });
      for (let step = 0; step < 20 && !last.current; step++)
        await new Promise((resolve) => setTimeout(resolve, 80));
      const event = last.current as { id: string; status: number | null; elapsed: number } | null;
      if (!event || !started.current.has(event.id)) throw new Error('没有匹配的开始和结束事件');
      if (event.status !== response.status || !Number.isFinite(event.elapsed) || event.elapsed < 0)
        throw new Error('返回状态或耗时不匹配');
      return '事件配对成功，HTTP ' + response.status + '，总耗时 ' + event.elapsed;
    } finally {
      clearTimeout(timer);
      controller.current = null;
      started.current.clear();
      last.current = null;
    }
  }
  return (
    <>
      <Panel eyebrow="交互测试" title="设置观察目标">
        {settings}
        <ActionButton
          label="发起单次测试 GET"
          disabled={state.phase === 'running'}
          onPress={() => void run(request)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected="开始和结束事件标识一致，状态码与本次请求相符。" />
      </Panel>
    </>
  );
}
export default function NetworkCase() {
  const [value, setValue] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const { state, run } = useCaseResult();
  function begin() {
    const text = value.trim();
    if (!/^https:\/\/[A-Za-z0-9.-]+(:\d{1,5})?(\/[A-Za-z0-9._~/-]*)?$/.test(text))
      throw new CaseConditionError('请使用无凭据、查询参数或片段的 HTTPS 测试地址');
    setEndpoint(new URL(text).href);
    return '已挂载观察器。点击测试按钮后才会发送请求。';
  }
  const settings = (
    <>
      <Field
        label="HTTPS 测试地址"
        autoCapitalize="none"
        editable={!endpoint}
        value={value}
        onChangeText={setValue}
      />
      {!endpoint ? (
        <ActionButton label="准备观察" onPress={() => void run(begin)} />
      ) : (
        <ActionButton label="停止观察" onPress={() => setEndpoint('')} />
      )}
    </>
  );
  return (
    <>
      <Panel eyebrow="用例说明" title="请求开始与完成">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>使用支持网络观察的 Demo 和自己有权调用的 HTTPS 小文件地址。</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. 填写「HTTPS 测试地址」，点击「准备观察」挂载对应主机的观察器。</Text>
        <Text>2. 点击「发起单次测试 GET」，查看「执行结果」中的状态码和耗时。</Text>
        <Text>3. 点击「停止观察」。可换一个测试主机再次执行。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>开始与结束事件的 ID 一致，状态码等于 HTTP 响应，耗时为非负数。</Text>
      </Panel>
      {endpoint ? (
        <Observation endpoint={endpoint} settings={settings} />
      ) : (
        <>
          <Panel eyebrow="交互测试" title="设置观察目标">
            {settings}
          </Panel>
          <Panel eyebrow="Result" title="执行结果">
            <CaseResult
              state={state.phase === 'error' ? state : undefined}
              expected="输入可访问的测试地址并完成请求验证。"
            />
          </Panel>
        </>
      )}
    </>
  );
}
