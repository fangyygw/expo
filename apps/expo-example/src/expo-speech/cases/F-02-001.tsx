import * as Speech from 'expo-speech';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '启动播报后触发开始回调（或进入 speaking 状态），调用 stop() 后触发停止回调且 isSpeakingAsync() 恢复为 false。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    let started = false;
    let stopped = false;
    let done = false;
    let speechError: string | null = null;
    try {
      await Speech.stop();
      Speech.speak('Expo SDK 57 跨平台语音合成队列中断与停止测试样例', {
        rate: 0.9,
        pitch: 1.0,
        volume: 0.1,
        onStart: () => {
          started = true;
        },
        onStopped: () => {
          stopped = true;
        },
        onDone: () => {
          done = true;
        },
        onError: (err) => {
          speechError = err?.message || String(err);
        },
      });

      const startDeadline = Date.now() + 2500;
      let sawSpeaking = false;
      while (!started && !speechError && !done && Date.now() < startDeadline) {
        if (await Speech.isSpeakingAsync()) {
          sawSpeaking = true;
          if (started) break;
        }
        await new Promise((r) => setTimeout(r, 80));
      }
      assertResult(speechError === null, '语音播报报错：' + String(speechError));
      assertResult(started || sawSpeaking, '2.5 秒内未收到 onStart 且 isSpeakingAsync 未变为 true');

      await Speech.stop();
      const stopDeadline = Date.now() + 1500;
      while (!stopped && !done && !speechError && Date.now() < stopDeadline) {
        await new Promise((r) => setTimeout(r, 80));
      }
      assertResult(speechError === null, '停止播报时报错：' + String(speechError));
      const finalSpeaking = await Speech.isSpeakingAsync();
      assertResult(!finalSpeaking, '调用 stop() 后 isSpeakingAsync() 仍为 true');
      return [
        `onStart=${started}，sawSpeaking=${sawSpeaking}`,
        `onStopped=${stopped}，onDone=${done}`,
        `stop() 后 isSpeakingAsync=${finalSpeaking}`,
      ].join('\n');
    } finally {
      await Speech.stop().catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'设备需具备可用 TTS 语音引擎，支持 iOS、Android 与 HarmonyOS。测试使用低音量并在结束后自动停止。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「播报并立即验证停止」。'}</Text>
        <Text>{'2. 程序等待播报开始后自动调用 stop()，并在 Result 中展示回调与状态复位结果。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="播报队列中断与停止回调">
        <ActionButton
          label="播报并立即验证停止"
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
