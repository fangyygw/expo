import { Platform, Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "鸿蒙等待约一秒后进入录音状态；Android / iOS 按上游规范调用 startRecordingAtTime(1) 后立即进入激活录音状态并正常采集。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      const start = Date.now();
      recorder.startRecordingAtTime(1);
      if (String(Platform.OS) === 'harmony') {
        assertResult(!recorder.isRecording, '未等待设定延迟');
        await waitFor(() => recorder.isRecording, '延迟录音启动');
        const elapsed = Date.now() - start;
        assertResult(elapsed >= 850, '录音启动过早');
        await waitFor(() => recorder.currentTime > 0.1, '延迟录音采集');
        await recorder.stop();
        return '鸿蒙延迟启动等待 ' + elapsed + ' ms';
      }
      await waitFor(() => recorder.isRecording && recorder.currentTime > 0.1, '录音启动并采集');
      if (Platform.OS === 'ios' && recorder.isRecording && !recorder.getStatus().isRecording) {
        recorder.record();
      }
      await recorder.stop();
      await waitFor(() => !recorder.isRecording, '录音停止', 2000);
      assertResult(!recorder.isRecording, '停止后仍处于录音状态');
      return Platform.OS === 'android'
        ? 'Android 按上游规范忽略 atTime 并立即开始录音，采集正常'
        : 'iOS 调用 startRecordingAtTime(1) 后立即进入激活录音状态，采集正常';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"配有麦克风的真机，退出其他录音或音频流用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「延迟一秒开始录音」。"}</Text>
        <Text>{"2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，调用 startRecordingAtTime(1)，按平台规范验证启动与采集并清理临时文件。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"延迟一秒开始录音"}>
        <ActionButton
          label={"延迟一秒开始录音"}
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
