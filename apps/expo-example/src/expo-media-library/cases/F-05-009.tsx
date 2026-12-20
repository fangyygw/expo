import { Text } from 'react-native';
import { Query } from 'expo-media-library';
import { requireReadAccess } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = 'limit(1) 只返回一项。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireReadAccess();
    const rows = await new Query().limit(1).exeForMetadata();
    if (rows.length === 0) {
      throw new CaseConditionError('媒体库暂无可见资产，请先在相册中保存至少一张图片。');
    }
    assertResult(rows.length === 1, '返回项数：' + rows.length);
    return '返回项数：' + rows.length + '，首项 ID：' + rows[0]?.id;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'授予照片读取权限，媒体库至少有 1 张可见图片。本用例只读，执行期间保持媒体库内容稳定。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「限制查询数量」，代码执行 Query.limit(1).exeForMetadata()。'}</Text>
        <Text>{'2. 在「执行结果」核对实际返回项数和判定。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={'限制查询数量'}>
        <ActionButton
          label={'限制查询数量'}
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
