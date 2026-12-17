import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "当前 uid 在可用输入列表中。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      const input = await recorder.getCurrentInput();
    assertResult(recorder.getAvailableInputs().some((item) => item.uid === input.uid), '当前输入不在可用列表');
    return JSON.stringify(input);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"鸿蒙带麦克风的真机，退出其他录音或音频流用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「读取当前录音输入」。"}</Text>
        <Text>{"2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，执行用例目标操作并清理临时文件。当前 uid 在可用输入列表中。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"读取当前录音输入"}>
        <ActionButton
          label={"读取当前录音输入"}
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
