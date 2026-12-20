import { Text } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { withRecorder } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '支持输入切换的设备（HarmonyOS API 26+ 且支持 DeviceEnhance）写入已枚举 uid 后回读一致；低版本系统或不支持 DeviceEnhance 时明确报告「条件不满足」。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withRecorder(async (recorder) => {
      await recorder.prepareToRecordAsync();
      const before = await recorder.getCurrentInput();
      try {
        await (recorder.setInput(before.uid) as unknown as Promise<void>);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (/ERR_UNAVAILABLE|DeviceEnhance|API 26/i.test(message)) {
          throw new CaseConditionError(
            '当前设备系统版本低于 HarmonyOS API 26 或不支持 SystemCapability.Multimedia.Audio.DeviceEnhance，系统限制不支持动态切换录音输入设备（' +
              message +
              '）。'
          );
        }
        throw error;
      }
      const after = await recorder.getCurrentInput();
      assertResult(after.uid === before.uid, '回读输入 UID 不一致');
      return 'uid=' + after.uid;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'鸿蒙带麦克风的真机，退出其他录音或音频流用例。动态切换输入设备需要 HarmonyOS API 26+ 及 DeviceEnhance 能力。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「选择当前录音输入」。'}</Text>
        <Text>{'2. 允许麦克风授权。代码使用 HIGH_QUALITY 准备临时录音器，尝试选择当前枚举的输入 uid 并回读，结束后清理临时文件。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'选择当前录音输入'}>
        <ActionButton
          label={'选择当前录音输入'}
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
