import * as Updates from 'expo-updates';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '启动常量类型合法，5 个公开枚举存在，latestContext 状态机字段完整且 useUpdates() 与启动状态一致。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const hookState = Updates.useUpdates();

  async function verify() {
    assertResult(typeof Updates.isEnabled === 'boolean', 'isEnabled 应为布尔值');
    assertResult(typeof Updates.isEmbeddedLaunch === 'boolean', 'isEmbeddedLaunch 应为布尔值');
    assertResult(typeof Updates.isEmergencyLaunch === 'boolean', 'isEmergencyLaunch 应为布尔值');
    assertResult(
      Updates.runtimeVersion === null || typeof Updates.runtimeVersion === 'string',
      'runtimeVersion 类型异常'
    );
    assertResult(
      Updates.channel === null || typeof Updates.channel === 'string',
      'channel 类型异常'
    );
    assertResult(
      Updates.updateId === null || typeof Updates.updateId === 'string',
      'updateId 类型异常'
    );
    assertResult(
      Updates.createdAt === null || Updates.createdAt instanceof Date,
      'createdAt 类型异常'
    );
    assertResult(
      Updates.launchDuration === null || typeof Updates.launchDuration === 'number',
      'launchDuration 类型异常'
    );
    assertResult(Boolean(Updates.manifest) && typeof Updates.manifest === 'object', 'manifest 异常');
    assertResult(
      Object.keys(Updates.UpdateCheckResultNotAvailableReason).length > 0 &&
        Object.keys(Updates.UpdateInfoType).length > 0 &&
        Object.keys(Updates.UpdatesCheckAutomaticallyValue).length > 0 &&
        Object.keys(Updates.UpdatesLogEntryCode).length > 0 &&
        Object.keys(Updates.UpdatesLogEntryLevel).length > 0,
      '公开枚举缺失'
    );
    const ctx = Updates.latestContext;
    assertResult(
      typeof ctx.isChecking === 'boolean' &&
        typeof ctx.isDownloading === 'boolean' &&
        typeof ctx.isUpdateAvailable === 'boolean' &&
        typeof ctx.isUpdatePending === 'boolean' &&
        typeof ctx.isRestarting === 'boolean' &&
        typeof ctx.isStartupProcedureRunning === 'boolean' &&
        typeof ctx.restartCount === 'number' &&
        typeof ctx.sequenceNumber === 'number' &&
        typeof ctx.downloadProgress === 'number',
      'latestContext 字段结构异常'
    );
    assertResult(
      hookState.currentlyRunning.isEmbeddedLaunch === Updates.isEmbeddedLaunch,
      'useUpdates().currentlyRunning.isEmbeddedLaunch 与顶层常量不一致'
    );
    return [
      `isEnabled=${Updates.isEnabled}, isEmbeddedLaunch=${Updates.isEmbeddedLaunch}, isEmergencyLaunch=${Updates.isEmergencyLaunch}`,
      `runtimeVersion=${JSON.stringify(Updates.runtimeVersion)}, checkAutomatically=${JSON.stringify(Updates.checkAutomatically)}`,
      `channel=${JSON.stringify(Updates.channel)}, updateId=${JSON.stringify(Updates.updateId)}, launchDuration=${JSON.stringify(Updates.launchDuration)}`,
      `latestContext.sequenceNumber=${ctx.sequenceNumber}, restartCount=${ctx.restartCount}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），不触发远程网络请求或应用重启。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「读取启动状态与枚举」。'}</Text>
        <Text>{'2. 在 Result 中核对常量值、状态机上下文与 useUpdates 一致性。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读取启动常量、枚举与 latestContext / useUpdates 状态">
        <ActionButton
          label="读取启动状态与枚举"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
