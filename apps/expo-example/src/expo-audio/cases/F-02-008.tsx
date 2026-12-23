import * as api from 'expo-audio';

import { Platform, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = String(Platform.OS) === 'harmony'
  ? '第二路播放时第一路自动停止。'
  : '两路播放器都能开始和停止。应用间音频焦点需与外部音源单独核验。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    await api.setAudioModeAsync({ interruptionMode: 'doNotMix' });
    const first = api.createAudioPlayer(sample);
    const second = api.createAudioPlayer(sample);
    try {
      first.muted = second.muted = true;
      first.loop = second.loop = true;
      await waitFor(() => first.isLoaded && second.isLoaded, '加载两路样例');
      first.play();
      await waitFor(() => first.playing, '第一路播放');
      second.play();
      await waitFor(() => second.playing, '第二路播放');
      if (String(Platform.OS) === 'harmony') {
        await waitFor(() => !first.playing, '第二路中断第一路');
        return '第一路 playing=false，第二路 playing=true';
      }
      const concurrent = first.playing;
      second.pause();
      first.pause();
      await waitFor(() => !second.playing && !first.playing, '两路暂停');
      return `两路播放和暂停成功，同应用并行播放=${concurrent}，未测试其他应用音频焦点。`;
    } finally {
      first.remove();
      second.remove();
      await api.setAudioModeAsync({ interruptionMode: 'mixWithOthers' });
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"在鸿蒙真机单独运行本用例，先结束其他音频 Demo。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「设置音频中断策略」。"}</Text>
        <Text>{"2. 用两只静音循环播放器依次播放，读取第一只的暂停状态。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"设置音频中断策略"}>
        <ActionButton
          label={"设置音频中断策略"}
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
