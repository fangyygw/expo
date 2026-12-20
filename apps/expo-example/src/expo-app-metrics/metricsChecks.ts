import AppMetrics, { type NetworkRequestCompletedEvent, type NetworkRequestStartedEvent } from 'expo-app-metrics';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export function requireNativeMetrics() {
  if (Platform.OS === 'web') throw new CaseConditionError('Web 构建没有原生性能指标或网络观察数据。');
}

export function demoEventName() {
  return 'expo-demo-metrics-' + Date.now();
}

export async function readDemoLog(name: string) {
  for (let attempt = 0; attempt < 15; attempt++) {
    const row = (await AppMetrics.getMainSession().getLogs()).find((entry) => entry.name === name);
    if (row) {
      assertResult(Number.isFinite(Date.parse(row.timestamp)), '没有读回对应的合成日志。');
      return row;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assertResult(false, '没有读回对应的合成日志。');
}

export function testUrl(value: string) {
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    throw new CaseConditionError('请输入有效的 HTTPS 测试地址。');
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new CaseConditionError('请使用无凭据、查询参数或片段的 HTTPS 测试地址。');
  }
  return parsed;
}

async function fetchStatus(endpoint: string) {
  const request = new AbortController();
  const timer = setTimeout(() => request.abort(), 15000);
  try {
    const response = await fetch(endpoint, { signal: request.signal, credentials: 'omit' });
    await response.arrayBuffer();
    return response.status;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkRequest(value: string, mode: 'started' | 'completed' | 'filter') {
  const url = testUrl(value);
  const observer = new AppMetrics.NetworkRequestObserver({ hosts: [url.hostname], methods: [mode === 'filter' ? 'HEAD' : 'GET'] });
  const starts: NetworkRequestStartedEvent[] = [];
  const completions: NetworkRequestCompletedEvent[] = [];
  const start = observer.addListener('requestStarted', (event) => starts.push(event));
  const completion = observer.addListener('requestCompleted', (event) => completions.push(event));
  try {
    if (mode === 'filter') {
      await fetchStatus(url.href);
      await new Promise((resolve) => setTimeout(resolve, 750));
      assertResult(starts.length === 0 && completions.length === 0, 'HEAD 过滤器错误地收到了 GET 事件。');
      observer.setFilter({ hosts: [url.hostname], methods: ['GET'] });
    }
    const status = await fetchStatus(url.href);
    for (let tick = 0; tick < 20 && !(mode === 'started' ? starts.length : completions.length); tick++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const started = starts.find((event) => event.method === 'GET' && new URL(event.url).hostname === url.hostname);
    assertResult(started && started.id && Number.isFinite(Date.parse(started.startedAt)), '没有捕获符合条件的 GET 开始事件。');
    if (mode === 'started') return '方法：GET；测试主机匹配；开始时间：' + started.startedAt;
    const ended = completions.find((event) => event.id === started.id);
    assertResult(ended && ended.statusCode === status && Number.isFinite(ended.totalDuration) && ended.totalDuration >= 0, '结束事件缺失或状态码和耗时不符。');
    return (mode === 'filter' ? 'HEAD 条件回调：0；GET 通过筛选。' : '') +
      'HTTP ' + status + '；耗时 ' + ended.totalDuration + ' 秒';
  } finally {
    start.remove();
    completion.remove();
    observer.release();
  }
}
