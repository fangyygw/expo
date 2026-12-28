import { StyleSheet, Text, View } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel, palette } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { StepLog, useStepLog } from '../StepLog';

const sample = '鸿蒙 Expo ✓';
const expected =
  'TextDecoder 解码 UTF-8 与 fatal 模式抛错；TextEncoderStream → TextDecoderStream 往返后文本不变。';

async function readAll(stream: ReadableStream<string>): Promise<string> {
  const reader = stream.getReader();
  let out = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    out += value;
  }
  return out;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const steps = useStepLog();

  async function verify() {
    steps.reset();
    assertResult(typeof TextDecoder === 'function', '全局缺少 TextDecoder。');
    const encoded = new TextEncoder().encode(sample);
    const decoder = new TextDecoder();
    const decoded = decoder.decode(encoded);
    steps.log(`TextDecoder('${decoder.encoding}').decode(${encoded.byteLength} 字节) → ${decoded}`);
    assertResult(decoded === sample, `解码结果 ${decoded} 与原文不一致。`);

    // Streaming decode across a split multi-byte sequence.
    const split = new TextDecoder();
    const partial = split.decode(encoded.subarray(0, 4), { stream: true }) + split.decode(encoded.subarray(4));
    steps.log(`stream:true 分段解码 → ${partial}`);
    assertResult(partial === sample, '分段解码结果不一致。');

    let fatalThrown = false;
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array([0xff, 0xfe, 0xfd]));
    } catch {
      fatalThrown = true;
    }
    steps.log(`fatal:true 解码非法字节 → ${fatalThrown ? '抛出 TypeError' : '未抛错'}`);
    assertResult(fatalThrown, 'fatal 模式解码非法字节应抛错。');

    assertResult(
      typeof TextEncoderStream === 'function' && typeof TextDecoderStream === 'function',
      '全局缺少 TextEncoderStream / TextDecoderStream。'
    );
    const source = new ReadableStream<string>({
      start(controller) {
        controller.enqueue('鸿蒙 ');
        controller.enqueue('Expo ✓');
        controller.close();
      },
    });
    const roundTrip = await readAll(
      source.pipeThrough(new TextEncoderStream()).pipeThrough(new TextDecoderStream())
    );
    steps.log(`TextEncoderStream → TextDecoderStream 往返 → ${roundTrip}`);
    assertResult(roundTrip === sample, `流式往返结果 ${roundTrip} 与原文不一致。`);
    return `decode=${decoded} · 分段一致 · fatal 抛错 · 流式往返=${roundTrip}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.block}>
          <Text style={styles.heading}>前置条件</Text>
          <Text style={styles.text}>{'expo 已安装 WinterCG 全局对象（TextDecoder / TextDecoderStream / TextEncoderStream）。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>测试步骤</Text>
          <Text style={styles.text}>{'1. 点击「核对文本编解码」。'}</Text>
          <Text style={styles.text}>{'2. 逐条核对步骤日志中的解码与流式往返结果，再看 Result。'}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading}>预期结果</Text>
          <Text style={styles.text}>• {expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={'TextDecoder 与文本流'}>
        <ActionButton
          label={'核对文本编解码'}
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
