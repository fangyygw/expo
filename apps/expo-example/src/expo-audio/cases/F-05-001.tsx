import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "已准备的录音器返回至少一个具有 uid 和 name 的输入。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      const inputs = recorder.getAvailableInputs();
    assertResult(inputs.length > 0 && inputs.every((input) => !!input.uid && !!input.name), '未枚举到有效输入');
    return JSON.stringify(inputs);
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"鸿蒙带麦克风的真机，退出其他录音或音频流用例。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「枚举录音输入」。"}</Text>
        <Text>{"2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，执行用例目标操作并清理临时文件。已准备的录音器返回至少一个具有 uid 和 name 的输入。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"枚举录音输入"}>
        <ActionButton
          label={"枚举录音输入"}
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
