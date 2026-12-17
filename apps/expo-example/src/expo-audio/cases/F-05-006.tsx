import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "观察到开始录音，随后在 0.7 至 1.6 秒内自动停止。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      recorder.recordForDuration(1);
    await waitFor(() => recorder.isRecording, '开始定时录音');
    await waitFor(() => !recorder.isRecording, '自动停止');
    const duration = recorder.getStatus().durationMillis;
    assertResult(duration >= 700 && duration <= 1600, '时长超出设定范围');
    return duration + ' ms';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"鸿蒙带麦克风的真机，退出其他录音或音频流用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「录制一秒后自动停止」。"}</Text>
        <Text>{"2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，执行用例目标操作并清理临时文件。观察到开始录音，随后在 0.7 至 1.6 秒内自动停止。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"录制一秒后自动停止"}>
        <ActionButton
          label={"录制一秒后自动停止"}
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
