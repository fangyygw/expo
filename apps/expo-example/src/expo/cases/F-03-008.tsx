import { fetch } from 'expo/fetch';
import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

const host = 'https://httpbin.org';
const url = `${host}/drip?numbytes=512&duration=2`;
const expected =
  'GET 200 且 512 字节；POST Uint8Array 回显 7 字节；bytes() 64 字节；getReader() 流式读满 2048 字节；clone() 两份文本一致；blob() 32 字节；AbortController 中止后抛出 fetch failed 错误。';

const postPayload = new Uint8Array([72, 97, 114, 109, 111, 110, 121]); // "Harmony"

async function readBlobByteLength(blob: Blob): Promise<number> {
  if (typeof blob.arrayBuffer === 'function') {
    return (await blob.arrayBuffer()).byteLength;
  }
  return await new Promise<number>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (result instanceof ArrayBuffer) {
        resolve(result.byteLength);
      } else {
        reject(new Error(`FileReader 未返回 ArrayBuffer：${typeof result}`));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader 读取 Blob 失败。'));
    reader.readAsArrayBuffer(blob);
  });
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      // 1. GET: fixed-length body delivered over a slow drip.
      const response = await fetch(url, {
        headers: { Accept: 'text/event-stream' },
        signal: controller.signal,
      });
      assertResult(response.status === 200, `GET 收到 HTTP ${response.status}，预期为 200。`);
      const getBuffer = await response.arrayBuffer();
      assertResult(getBuffer.byteLength === 512, `GET 收到 ${getBuffer.byteLength} 字节，预期为 512。`);
      steps.log(`GET /drip → HTTP ${response.status} · ${getBuffer.byteLength} 字节`);

      // 2. POST with a Uint8Array body.
      const post = await fetch(`${host}/post`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: postPayload,
        signal: controller.signal,
      });
      assertResult(post.ok, `POST 收到 HTTP ${post.status}，预期为 2xx。`);
      const echoed = (await post.json()) as { data?: string; headers?: Record<string, string> };
      const echoedLength = echoed.headers?.['Content-Length'];
      assertResult(
        echoed.data === 'Harmony' || echoedLength === String(postPayload.byteLength),
        `POST 回显异常：data=${String(echoed.data)} Content-Length=${String(echoedLength)}`
      );
      steps.log(`POST /post (Uint8Array ${postPayload.byteLength} 字节) → 回显 ${String(echoed.data)}`);

      // 3. bytes()
      const bytesResponse = await fetch(`${host}/bytes/64?seed=7`, { signal: controller.signal });
      const bytes = await bytesResponse.bytes();
      assertResult(
        bytes instanceof Uint8Array && bytes.byteLength === 64,
        `bytes() 返回 ${bytes.byteLength} 字节，预期为 64。`
      );
      steps.log(`bytes() → Uint8Array(${bytes.byteLength})`);

      // 4. body.getReader() streaming
      const streamResponse = await fetch(`${host}/stream-bytes/2048?chunk_size=256&seed=3`, {
        signal: controller.signal,
      });
      assertResult(streamResponse.body != null, 'response.body 为空，无法流式读取。');
      const reader = streamResponse.body!.getReader();
      let chunkCount = 0;
      let streamed = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunkCount += 1;
        streamed += value.byteLength;
      }
      assertResult(streamed === 2048, `流式读取共 ${streamed} 字节，预期为 2048。`);
      assertResult(streamResponse.bodyUsed, '流式读取后 bodyUsed 应为 true。');
      steps.log(`body.getReader() → ${chunkCount} 个分块 · ${streamed} 字节 · bodyUsed=true`);

      // 5. clone()
      const original = await fetch(`${host}/json`, { signal: controller.signal });
      const copy = original.clone();
      const [left, right] = await Promise.all([original.text(), copy.text()]);
      assertResult(left.length > 0 && left === right, 'clone() 后两份响应文本不一致。');
      steps.log(`clone() → 两份文本一致（${left.length} 字符）`);

      // 6. blob()
      const blobResponse = await fetch(`${host}/bytes/32?seed=9`, { signal: controller.signal });
      const blob = await blobResponse.blob();
      const blobSize = blob.size;
      const blobType = blob.type;
      let blobByteLength = 0;
      try {
        blobByteLength = await readBlobByteLength(blob);
      } finally {
        (blob as Blob & { close?: () => void }).close?.();
      }
      assertResult(
        blobSize === 32 && blobByteLength === 32,
        `blob() size=${blobSize} arrayBuffer=${blobByteLength}，预期均为 32。`
      );
      steps.log(`blob() → size ${blobSize} · type ${blobType || '(空)'}`);

      // 7. AbortController → FetchError
      const abortController = new AbortController();
      const abortTimer = setTimeout(() => abortController.abort(), 300);
      let abortMessage = '';
      try {
        const slow = await fetch(`${host}/delay/10`, { signal: abortController.signal });
        await slow.arrayBuffer();
      } catch (error) {
        abortMessage = error instanceof Error ? error.message : String(error);
      } finally {
        clearTimeout(abortTimer);
      }
      assertResult(abortMessage.length > 0, '中止后请求未抛错。');
      assertResult(
        abortMessage.startsWith('fetch failed') || abortMessage.toLowerCase().includes('abort'),
        `中止错误信息异常：${abortMessage}`
      );
      steps.log(`AbortController.abort() → ${abortMessage}`);

      return `GET 512 · POST 7 · bytes 64 · stream ${streamed}/${chunkCount} 块 · clone 一致 · blob 32 · abort 已抛错`;
    } finally {
      clearTimeout(timeout);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>设备可以访问 httpbin.org；expo/fetch 使用平台原生流式传输。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>1. 核对「请求地址」指定 512 字节和 2 秒传输时间。</Text>
          <Text style={styles.text}>
            2. 点击「执行 expo/fetch 全流程」，依次执行 GET、POST Uint8Array、bytes()、getReader() 流式读取、clone()、blob() 与 AbortController 中止。
          </Text>
          <Text style={styles.text}>3. 在步骤日志中逐项核对，再看 Result 判定。</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>{expected} 任一步骤失败、超时或字节数不符时显示 FAIL。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="expo/fetch 请求与流式读取">
        <DataRow label="请求地址" value={url} />
        <ActionButton
          label="执行 expo/fetch 全流程"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        <StepLog lines={steps.lines} />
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
