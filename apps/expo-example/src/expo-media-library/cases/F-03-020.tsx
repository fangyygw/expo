import { Text } from 'react-native';
import { withSample } from '../mediaFixtures';
import { assertResult } from '../../validation/publicTypes';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';

const expected = "收藏后回读 true，取消后回读 false。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    return withSample(async (asset) => {
      await asset.setFavorite(true);
      const enabled = await asset.getFavorite();
      assertResult(enabled === true, '收藏后仍为 false');
      await asset.setFavorite(false);
      const disabled = await asset.getFavorite();
      assertResult(disabled === false, '取消后仍为 true');
      return '收藏：' + enabled + '，取消：' + disabled;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"允许媒体库访问。程序使用内置 160 × 96 PNG，系统可能提示保存或删除。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「切换样例收藏」，代码执行 Asset.setFavorite。"}</Text>
        <Text>{"2. 在「执行结果」核对实际返回和判定。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"切换样例收藏"}>
        <ActionButton
          label={"切换样例收藏"}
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
