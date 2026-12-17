import { fetch } from 'expo/fetch';
import { StyleSheet, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const url = 'https://httpbin.org/drip?numbytes=512&duration=2';
const expected = 'HTTP 200，响应体共 512 字节。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(url, {
        headers: { Accept: 'text/event-stream' },
        signal: controller.signal,
      });
      assertResult(response.status === 200, `收到 HTTP ${response.status}，预期为 200。`);
      const { byteLength } = await response.arrayBuffer();
      assertResult(byteLength === 512, `收到 ${byteLength} 字节，预期为 512。`);
      return `HTTP ${response.status} · ${byteLength} 字节`;
    } finally {
      clearTimeout(timeout);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>设备可以访问 httpbin.org。鸿蒙使用宿主网络，流式读取待适配。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 核对「请求地址」指定 512 字节和 2 秒传输时间。</Text>
          <Text style={styles.text}>2. 点击「发送 GET 请求」，在执行结果中核对状态码和响应字节数。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{expected} HTTP 错误、超时或字节数不符时显示 FAIL。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="请求固定长度的 HTTP 响应">
        <DataRow label="请求地址" value={url} />
        <ActionButton
          label="发送 GET 请求"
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

const styles = StyleSheet.create({
  block: { gap: 4 },
  heading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  text: { color: palette.text, fontSize: 13, lineHeight: 20 },
});
