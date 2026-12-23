import * as api from 'expo-audio';

import { Platform, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { sample } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "已销毁引用拒绝继续操作。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const playlist = api.createAudioPlaylist();
    playlist.destroy();
    if (String(Platform.OS) !== 'harmony') playlist.release();
    try {
      playlist.add(String(Platform.OS) === 'harmony' ? sample : { uri: 'file:///disposed-check.wav' });
    } catch (error) {
      const detail = String(error);
      assertResult(/releas|disposed|invalid|shared object/i.test(detail), detail);
      return detail;
    }
    throw new Error('已销毁列表仍可追加音轨');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「销毁播放列表」。"}</Text>
        <Text>{"2. 创建并销毁空列表，再向已销毁对象追加样例。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"销毁播放列表"}>
        <ActionButton
          label={"销毁播放列表"}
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
