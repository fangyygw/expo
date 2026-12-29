import * as API from 'expo-notifications';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = '写入角标后回读一致；若系统不支持返回 false 则提示条件不满足；结束后恢复原值并验证。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    if (!(await API.getPermissionsAsync()).granted) {
      throw new CaseConditionError('请先授予系统通知权限后再写入角标。');
    }
    const previous = await API.getBadgeCountAsync();
    const wanted = previous === 2 ? 3 : 2;
    let wrote = false;
    try {
      wrote = await API.setBadgeCountAsync(wanted);
      if (!wrote) {
        throw new CaseConditionError(`当前设备或系统桌面（${Platform.OS}）不支持设置角标。`);
      }
      const readBack = await API.getBadgeCountAsync();
      assertResult(readBack === wanted, `角标回读不一致：预期 ${wanted}，实际 ${readBack}。`);
    } finally {
      if (wrote) {
        await API.setBadgeCountAsync(previous).catch(() => {});
      }
    }
    const restored = await API.getBadgeCountAsync();
    assertResult(restored === previous, `角标未恢复原值：预期 ${previous}，实际 ${restored}。`);
    return `原值 ${previous} → 写入并回读 ${wanted} → 已恢复 ${restored}。`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用真机并允许通知权限（部分 Android 桌面或设备可能不支持角标）。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「设置并恢复角标数」。'}</Text>
        <Text>{'2. 在「执行结果」核对原值、写入回读值及恢复值。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="设置并恢复角标数">
        <ActionButton
          label="设置并恢复角标数"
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
