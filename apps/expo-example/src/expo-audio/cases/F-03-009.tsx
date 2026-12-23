import * as api from 'expo-audio';

import { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { audibleSampleA, enableLockScreenPlaybackMode, waitFor } from '../fixtures';


const expected = "调用 clearLockScreenControls 并暂停播放后，人工核对控制中心示例媒体卡片消失。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const sourceA = useMemo(() => audibleSampleA(), []);
  const player = api.useAudioPlayer(sourceA);
  const [shown, setShown] = useState(false);
  const [cleared, setCleared] = useState(false);
  async function verify() {

    if (!shown) throw new CaseConditionError('请先点击「显示示例卡片」。');
    player.clearLockScreenControls();
    player.pause();
    await new Promise((resolve) => setTimeout(resolve, 200));
    setCleared(true);
    return '已调用 clearLockScreenControls 并暂停会话，请打开控制中心确认卡片已移除';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"真机控制中心支持媒体卡片，请调高媒体音量。退出页面时释放播放器。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「显示示例卡片」，确认听到样例 A 且卡片标题为 Expo 方法点测 A 后返回。"}</Text>
        <Text>{"2. 点击「清除系统媒体卡片」（内部清除控制并暂停播放）后重新打开控制中心确认卡片已移除。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"清除系统媒体卡片"}>
        <ActionButton
          label="显示示例卡片"
          disabled={state.phase === 'running'}
          onPress={() => {
            setCleared(false);
            void run(async () => {
              await enableLockScreenPlaybackMode();
              if (!player.isLoaded) {
                player.replace(sourceA);
                await waitFor(() => player.isLoaded, '加载样例音轨 A');
              }
              player.muted = false;
              player.volume = 1;
              player.loop = true;
              player.setActiveForLockScreen(true, { title: 'Expo 方法点测 A', artist: 'Expo SDK 57' });
              player.play();
              await waitFor(() => player.playing, '开始播放');
              setShown(true);
              return 'playing=true（正在播放样例 A），等待清除示例卡片';
            });
          }}
        />
        <ActionButton
          label={"清除系统媒体卡片"}
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} manual ready={cleared && state.phase === "success"} />
      </Panel>
    </>
  );
}
