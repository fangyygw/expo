import * as Updates from 'expo-updates';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '启用更新控制器的构建可读写并清理临时 ExtraParam；未启用更新时（isEnabled=false）若平台拒绝则提示条件不满足。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    const key = 'qa_extra_' + Date.now();
    try {
      await Updates.setExtraParamAsync(key, 'v1');
      const params = await Updates.getExtraParamsAsync();
      assertResult(params[key] === 'v1', `读取附加参数不符：${JSON.stringify(params)}`);
      await Updates.setExtraParamAsync(key, null);
      const afterClear = await Updates.getExtraParamsAsync();
      assertResult(afterClear[key] === undefined, '清理附加参数后键值仍存在');
      return `临时参数 ${key} 写入 v1 → 回读一致 → 置 null 清理完成`;
    } catch (error) {
      const msg = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      if (
        /NotAvailableInDevClientException|not supported in development builds/i.test(msg) ||
        (!Updates.isEnabled &&
          /ERR_UPDATES_DISABLED|disabled|not enabled|development mode|only available/i.test(msg))
      ) {
        throw new CaseConditionError(
          `当前构建（${Platform.OS}）为开发模式或未启用 expo-updates 控制器，不支持读写 ExtraParams：${msg}`
        );
      }
      throw error;
    } finally {
      await Updates.setExtraParamAsync(key, null).catch(() => {});
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），临时键会在 finally 中自动清除。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证 ExtraParams 读写」。'}</Text>
        <Text>{'2. 在 Result 中查看读写清理结果或禁用模式提示。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="读写更新附加参数 setExtraParamAsync / getExtraParamsAsync">
        <ActionButton
          label="验证 ExtraParams 读写"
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
