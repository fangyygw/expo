import { File } from 'expo-file-system';
import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder, waitFor } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "停止后 isRecording 为 false，录音文件存在且大小大于 0。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      recorder.record();
    await waitFor(() => recorder.isRecording && recorder.currentTime > 0.3, '录音进度');
    await recorder.stop();
    assertResult(!recorder.isRecording && !!recorder.uri, '停止后状态异常');
    const file = new File(recorder.uri);
    assertResult(file.exists && file.size > 0, '录音文件为空');
    return 'isRecording=false，文件大小 ' + file.size + ' 字节';
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"鸿蒙带麦克风的真机，退出其他录音或音频流用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「停止录音并核对文件」。"}</Text>
        <Text>{"2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，执行用例目标操作并清理临时文件。停止后 isRecording 为 false，录音文件存在且大小大于 0。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"停止录音并核对文件"}>
        <ActionButton
          label={"停止录音并核对文件"}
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
