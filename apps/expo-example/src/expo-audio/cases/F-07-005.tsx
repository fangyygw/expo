import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

import { assertResult } from '../../validation/publicTypes';

const expected = "录音器具有 ID，初始未录音、未准备且时长为 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();
  const recorder = api.useAudioRecorder(api.RecordingPresets.HIGH_QUALITY);
  async function verify() {

    const status = recorder.getStatus();
    assertResult(
      !!recorder.id && !recorder.isRecording && !status.isRecording && !status.canRecord &&
        status.durationMillis === 0,
      '初始录音状态不符'
    );
    return JSON.stringify({ recording: status.isRecording, durationMillis: status.durationMillis, hasUri: !!recorder.uri });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「创建 Hook 录音器」。"}</Text>
        <Text>{"2. 页面挂载时创建 Hook 对象，按钮读取当前字段。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"创建 Hook 录音器"}>
        <ActionButton
          label={"创建 Hook 录音器"}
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
