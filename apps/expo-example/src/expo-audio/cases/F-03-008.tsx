import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = "播放状态为 true，人工核对系统卡片标题 Expo 方法点测 B。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const player = api.useAudioPlayer(sample, { downloadFirst: true });
  async function verify() {

    player.muted = true;
    player.loop = true;
    await waitFor(() => player.isLoaded, '加载内置音轨');
    player.setActiveForLockScreen(true, { title: 'Expo 方法点测 A' });
    player.play();
    await waitFor(() => player.playing, '开始播放');
    player.updateLockScreenMetadata({ title: 'Expo 方法点测 B' });
    return 'playing=' + player.playing;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"真机控制中心支持媒体卡片。退出页面时释放播放器。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「更新系统媒体卡片标题」。"}</Text>
        <Text>{"2. 样例开始静音播放后，代码把卡片标题从 Expo 方法点测 A 改成 B。打开系统媒体控制中心查看。 在「执行结果」核对实际回显。"}</Text>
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
