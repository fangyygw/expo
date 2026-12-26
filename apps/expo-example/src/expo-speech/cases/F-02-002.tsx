import * as Speech from 'expo-speech';
import { useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '触发 onStart 与 onDone 且结束后 isSpeakingAsync() 为 false，再由人工确认能听到清晰、符合所选语速的播报语音。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [rate, setRate] = useState(1.0);
  const [status, setStatus] = useState('空闲');
  const busy = state.phase === 'running';

  async function verify() {
    let started = false;
    let done = false;
    let speechError: string | null = null;
    try {
      await Speech.stop();
      setStatus('播报中...');
      Speech.speak('你好，Expo 语音合成正常', {
        rate,
        pitch: 1.0,
        volume: 0.8,
        onStart: () => {
          started = true;
        },
        onDone: () => {
          done = true;
        },
        onError: (err) => {
          speechError = err?.message || String(err);
        },
      });
      const deadline = Date.now() + 8000;
      while (!done && !speechError && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 120));
      }
      assertResult(speechError === null, '语音播报报错：' + String(speechError));
      assertResult(started, '未收到 onStart 回调');
      assertResult(done, '8 秒内未收到 onDone 回调');
      const speaking = await Speech.isSpeakingAsync();
      assertResult(!speaking, '播报完成后 isSpeakingAsync() 仍为 true');
      setStatus('已完成');
      return `语速=${rate} | onStart=${started} | onDone=${done} | 结束后 isSpeaking=${speaking}。请人工核对听感。`;
    } catch (error) {
      setStatus('失败');
      throw error;
    } finally {
      await Speech.stop().catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'调高设备媒体音量，支持 iOS、Android 与 HarmonyOS。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 选择语速（0.8 / 1.0 / 1.2），点击「播放测试语音」。'}</Text>
        <Text>{'2. 等待自动校验起止回调完成，人工确认能听到“你好，Expo 语音合成正常”。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="语音播报完成与听感核验">
        <DataRow label="当前状态" value={status} />
        <ActionRow>
          {[0.8, 1.0, 1.2].map((item) => (
            <ActionButton
              key={item}
              label={`${item}x`}
              tone={rate === item ? 'primary' : 'secondary'}
              disabled={busy}
              onPress={() => setRate(item)}
            />
          ))}
        </ActionRow>
        <ActionButton
          label="播放测试语音"
          disabled={busy}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
