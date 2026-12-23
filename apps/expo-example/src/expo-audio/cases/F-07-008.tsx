import * as api from 'expo-audio';
import { useMemo, useRef } from 'react';
import { Platform, Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { pureAudioWavSource, waitFor } from '../fixtures';


const expected = "播放音轨后收到非空实时音频采样帧。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const audioSource = useMemo(() => pureAudioWavSource(), []);
  const player = api.useAudioPlayer(audioSource);
  const frames = useRef(0);
  api.useAudioSampleListener(player, (data) => {
    frames.current += data.channels[0]?.frames.length ?? 0;
  });
  async function verify() {

    if (!player.isAudioSamplingSupported) {
      throw new CaseConditionError(
        'HarmonyOS AVPlayer 未向应用开放实时播放音频采样回调（player.isAudioSamplingSupported = false），该能力受系统限制不适用；如需实时麦克风 PCM 采集请使用 useAudioStream。'
      );
    }
    if (Platform.OS === 'android') {
      const permission = await api.getRecordingPermissionsAsync();
      if (!permission.granted) {
        throw new CaseConditionError(
          'Android 音频采样（Visualizer）需要麦克风权限（RECORD_AUDIO），请先在权限用例或系统设置中授权。'
        );
      }
    }
    await api.setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
      interruptionMode: 'doNotMix',
    });
    frames.current = 0;
    player.muted = false;
    player.volume = 0.02;
    player.loop = true;
    await waitFor(() => player.isLoaded, '音轨加载');
    player.play();
    try {
      await waitFor(() => frames.current > 0, '音轨采样');
      return '收到 ' + frames.current + ' 帧';
    } finally {
      player.pause();
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「监听音轨采样」。"}</Text>
        <Text>{"2. 代码静音播放内置音轨并计数采样回调。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"监听音轨采样"}>
        <ActionButton
          label={"监听音轨采样"}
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
