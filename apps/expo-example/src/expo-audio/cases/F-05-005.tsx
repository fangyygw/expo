import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "暂停前正在录音，暂停后时长大于 0 且保持稳定。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      recorder.record();
    await waitFor(() => recorder.isRecording && recorder.currentTime > 0.1, '开始录音');
    recorder.pause();
    await waitFor(() => !recorder.isRecording, '录音暂停');
    const start = recorder.getStatus().durationMillis;
    await new Promise((resolve) => setTimeout(resolve, 250));
    const end = recorder.getStatus().durationMillis;
    assertResult(start > 0 && Math.abs(end - start) < 50, '暂停后时长仍增长');
    return start + ' → ' + end + ' ms';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"鸿蒙带麦克风的真机，退出其他录音或音频流用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「暂停录音」。"}</Text>
        <Text>{"2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，执行用例目标操作并清理临时文件。暂停前正在录音，暂停后时长大于 0 且保持稳定。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"暂停录音"}>
        <ActionButton
          label={"暂停录音"}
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
