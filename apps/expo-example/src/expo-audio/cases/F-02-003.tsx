import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { localSample } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "清单包含本次使用的样例 URI。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const uri = await localSample();
    try {
      await api.preload(uri, { preferredForwardBufferDuration: 2 });
      const sources = await api.getPreloadedSources();
      assertResult(sources.every((source) => typeof source === 'string') && sources.includes(uri), '预载清单与预期不符');
      return JSON.stringify(sources);
    } finally {
      await api.clearPreloadedSource(uri);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"安装包含 expo-audio 的测试包。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{"1. 点击「预载音轨」。"}</Text>
        <Text>{"2. 用 2 秒缓冲选项预载本地音轨，再读取预载清单。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"预载音轨"}>
        <ActionButton
          label={"预载音轨"}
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
