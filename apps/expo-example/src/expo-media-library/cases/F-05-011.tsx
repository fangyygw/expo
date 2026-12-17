import { Text } from 'react-native';
import { AssetField, Query } from 'expo-media-library';
import { requireReadAccess } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';
import { CaseConditionError } from '../../registry';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "升序和降序最多返回 5 项，各数组的宽度单调排序。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    await requireReadAccess();
    const asc = await new Query().gt(AssetField.WIDTH, 0).orderBy(AssetField.WIDTH).limit(5).exeForMetadata();
    const desc = await new Query().gt(AssetField.WIDTH, 0).orderBy({ key: AssetField.WIDTH, ascending: false }).limit(5).exeForMetadata();
    if (asc.length < 2 || desc.length < 2) throw new CaseConditionError("媒体库至少需要两项有宽度的资产。");
    const widths = (rows: typeof asc) => rows.map(({ width }) => width ?? 0);
    const ascending = widths(asc);
    const descending = widths(desc);
    if (Math.max(...ascending, ...descending) === Math.min(...ascending, ...descending)) {
      throw new CaseConditionError('请准备至少两项不同宽度的图片再验证排序。');
    }
    assertResult(ascending.every((n, i) => i === 0 || ascending[i - 1]! <= n) && descending.every((n, i) => i === 0 || descending[i - 1]! >= n), "宽度顺序不符");
    assertResult(ascending[0]! < descending[0]!, '降序首项应比升序首项宽。');
    return "升序：" + ascending.join(", ") + "\n降序：" + descending.join(", ");
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"授予照片读取权限，媒体库有可见图片。本用例只读，执行期间保持媒体库内容稳定。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「按图片宽度排序」，代码执行 Query.orderBy。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"按图片宽度排序"}>
        <ActionButton
          label={"按图片宽度排序"}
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
