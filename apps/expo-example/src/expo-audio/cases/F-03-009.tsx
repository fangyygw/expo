import * as api from 'expo-audio';

import { useState } from 'react';
import { Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample, waitFor } from '../fixtures';


const expected = "当前音轨仍在静音播放，人工核对示例卡片消失。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const player = api.useAudioPlayer(sample, { downloadFirst: true });
  const [cleared, setCleared] = useState(false);
  async function verify() {

    if (!player.playing) throw new CaseConditionError('请先显示示例卡片。');
    player.clearLockScreenControls();
    setCleared(true);
    return 'playing=' + player.playing;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"真机控制中心支持媒体卡片。退出页面时释放播放器。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「显示示例卡片」，确认标题后返回。"}</Text>
        <Text>{"2. 点击「清除系统媒体卡片」后重新打开控制中心。 在「执行结果」核对实际回显。"}</Text>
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
              player.muted = true;
              player.loop = true;
              await waitFor(() => player.isLoaded, '加载内置音轨');
              player.setActiveForLockScreen(true, { title: 'Expo 方法点测 A' });
              player.play();
              await waitFor(() => player.playing, '开始播放');
              return 'playing=true，等待清除示例卡片';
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
