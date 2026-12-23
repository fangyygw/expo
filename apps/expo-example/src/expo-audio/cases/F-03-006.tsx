import * as api from 'expo-audio';

import { Platform, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

import { assertResult } from '../../validation/publicTypes';

const expected = "调用收到已释放引用的错误。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const player = api.createAudioPlayer(null);
    player.remove();
    // On Android/iOS remove() detaches the player from the registry.
    // Only release() invalidates the JS shared object.
    if (String(Platform.OS) !== 'harmony') player.release();
    try {
      player.play();
    } catch (error) {
      const detail = String(error);
      assertResult(/releas|disposed|invalid|shared object/i.test(detail), detail);
      return detail;
    }
    throw new Error('已移除的播放器仍可调用 play');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「移除播放器」。"}</Text>
        <Text>{"2. 释放空播放器，再尝试调用已释放对象的 play。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"移除播放器"}>
        <ActionButton
          label={"移除播放器"}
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
