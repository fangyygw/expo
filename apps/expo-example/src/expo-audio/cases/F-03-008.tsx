import * as api from 'expo-audio';
import { useMemo } from 'react';
import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { audibleSampleA, audibleSampleB, enableLockScreenPlaybackMode, waitFor } from '../fixtures';


const expected = "可听到切换为下行双音旋律 B 且 playing 为 true，人工核对系统卡片标题 Expo 方法点测 B。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const sourceA = useMemo(() => audibleSampleA(), []);
  const sourceB = useMemo(() => audibleSampleB(), []);
  const player = api.useAudioPlayer(sourceA);
  async function verify() {

    await enableLockScreenPlaybackMode();
    player.muted = false;
    player.volume = 1;
    player.loop = true;
    await waitFor(() => player.isLoaded, '加载样例音轨 A');
    player.setActiveForLockScreen(true, { title: 'Expo 方法点测 A', artist: 'Expo SDK 57' });
    player.play();
    await waitFor(() => player.playing, '开始播放 A');
    player.replace(sourceB);
    player.loop = true;
    await waitFor(() => player.isLoaded, '加载样例音轨 B');
    player.play();
    await waitFor(() => player.playing, '切换播放 B');
    player.updateLockScreenMetadata({ title: 'Expo 方法点测 B', artist: 'Expo SDK 57' });
    return 'playing=' + player.playing + '（已切换至样例 B）';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"真机控制中心支持媒体卡片，请调高媒体音量。退出页面时释放播放器。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「更新系统媒体卡片标题」。"}</Text>
        <Text>{"2. 代码先播放样例 A 并设置标题 Expo 方法点测 A，随后切换播放样例 B 并把卡片标题改成 Expo 方法点测 B。打开系统媒体控制中心查看。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"更新系统媒体卡片标题"}>
        <ActionButton
          label={"更新系统媒体卡片标题"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={state.phase === "success"} />
      </Panel>
    </>
  );
}
