import * as StoreReview from 'expo-store-review';
import { Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected =
  '调用后回显接口结果；若测试包未上架应用市场、未登录商店账号或命中频控则提示条件不满足。面板是否出现由人工确认。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  async function verify() {
    if (!(await StoreReview.isAvailableAsync())) {
      throw new CaseConditionError('当前设备不支持原生评价入口。');
    }
    try {
      await StoreReview.requestReview();
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      const msg = error instanceof Error ? error.message : String(error);
      if (
        code === 'ERR_STORE_REVIEW_FAILED' ||
        /102150000|RMUnsuccessfulTaskException|RMTaskException|not signed in|AppGallery/i.test(msg)
      ) {
        throw new CaseConditionError(
          `当前测试包未上架应用市场、未登录商店账号或命中评分弹窗频控限制：${code ? code + ' ' : ''}${msg}`
        );
      }
      throw error;
    }
    return '本次调用已完成。请记录系统评价面板是否出现。';
  }
  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'设备和应用需具备原生评价能力且满足应用市场评分前提（支持 iOS、Android 与 HarmonyOS）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「完成样例操作」，程序检查系统能力并请求一次评价。'}</Text>
        <Text>{'2. 若出现系统评价面板，确认可见后关闭；若命中未上架/未登录/频控限制，核对 Result 条件说明。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="请求系统评价">
        <ActionButton
          label="完成样例操作"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} manual ready={state.phase === 'success'} />
      </Panel>
    </>
  );
}
