import * as api from 'expo-audio';

import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { localSample } from '../fixtures';
import { assertResult } from '../../validation/publicTypes';

const expected = "清单为空数组。";

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {

    const uri = await localSample();
    try {
      await api.preload(uri);
    await api.clearAllPreloadedSources();
      const sources = await api.getPreloadedSources();
      assertResult(sources.every((source) => typeof source === 'string') && sources.length === 0, '预载清单与预期不符');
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
        <Text>{"1. 点击「清空预载缓存」。"}</Text>
        <Text>{"2. 先预载内置音轨，清空当前应用音频预载，再查询清单。 在「执行结果」核对实际回显。"}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"清空预载缓存"}>
        <ActionButton
          label={"清空预载缓存"}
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
