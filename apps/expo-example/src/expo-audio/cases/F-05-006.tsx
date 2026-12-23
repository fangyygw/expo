import { File } from 'expo-file-system';
import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "观察到开始录音，随后在 0.65 至 2.2 秒内自动停止，且录音文件存在并大于 0 字节。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      recorder.recordForDuration(1);
      await waitFor(() => recorder.isRecording, '开始定时录音');
      const startedAt = Date.now();
      await waitFor(() => !recorder.isRecording, '自动停止');
      const elapsed = Date.now() - startedAt;
      assertResult(elapsed >= 650 && elapsed <= 2200, '自动停止耗时超出设定范围: ' + elapsed + ' ms');
      assertResult(!!recorder.uri, '缺少录音文件 URI');
      await waitFor(() => {
        const file = new File(recorder.uri!);
        return file.exists && file.size > 0;
      }, '录音文件落盘', 2000);
      const file = new File(recorder.uri!);
      return `自动停止耗时 ${elapsed} ms，文件 ${file.size} 字节`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"配有麦克风的真机，退出其他录音或音频流用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「录制一秒后自动停止」。"}</Text>
        <Text>{"2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，执行定时录音并核对自动停止耗时与文件大小，随后清理临时文件。 在「执行结果」核对实际回显。"}</Text>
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
