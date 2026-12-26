import * as Brownfield from 'expo-brownfield';
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  'useSharedState 正确初始化为 10，经直接赋值（25）与函数式更新（+5 → 30）后与 getSharedStateValue 一致并自动清理。';

function SharedStateProbe({
  stateKey,
  onReady,
}: {
  stateKey: string;
  onReady: (api: {
    getValue: () => number | undefined;
    setValue: (v: number | ((prev: number | undefined) => number)) => void;
  }) => void;
}) {
  const [val, setVal] = Brownfield.useSharedState<number>(stateKey, 10);
  const valRef = useRef(val);
  valRef.current = val;
  useEffect(() => {
    onReady({
      getValue: () => valRef.current,
      setValue: setVal,
    });
  }, [onReady, setVal]);
  return <Text>{`Hook 当前值：${String(val)}`}</Text>;
}

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [probeKey, setProbeKey] = useState<string | null>(null);
  const apiRef = useRef<null | {
    getValue: () => number | undefined;
    setValue: (v: number | ((prev: number | undefined) => number)) => void;
  }>(null);

  async function verify() {
    const key = 'bf_hook_' + Date.now();
    apiRef.current = null;
    setProbeKey(key);
    try {
      const mountDeadline = Date.now() + 2000;
      while (!apiRef.current && Date.now() < mountDeadline) {
        await new Promise((r) => setTimeout(r, 60));
      }
      assertResult(Boolean(apiRef.current), 'useSharedState 子组件未挂载');
      await new Promise((r) => setTimeout(r, 120));
      const initial = Brownfield.getSharedStateValue<number>(key);
      assertResult(initial === 10, `初始值应为 10，实际为 ${String(initial)}`);

      apiRef.current!.setValue(25);
      await new Promise((r) => setTimeout(r, 150));
      const afterDirect = Brownfield.getSharedStateValue<number>(key);
      assertResult(afterDirect === 25, `直接赋值后应为 25，实际为 ${String(afterDirect)}`);

      apiRef.current!.setValue((prev) => (prev ?? 0) + 5);
      await new Promise((r) => setTimeout(r, 150));
      const afterUpdater = Brownfield.getSharedStateValue<number>(key);
      assertResult(afterUpdater === 30, `函数式更新后应为 30，实际为 ${String(afterUpdater)}`);

      return `初始值=${initial} → 直接赋值=${afterDirect} → 函数式更新=${afterUpdater}（临时键已清理）`;
    } finally {
      setProbeKey(null);
      apiRef.current = null;
      Brownfield.deleteSharedState(key);
    }
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'跨平台运行（iOS、Android、HarmonyOS），仅操作临时键并在结束后自动清理。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「验证 useSharedState Hook」。'}</Text>
        <Text>{'2. 程序挂载组件并依次校验初始值 10、赋值 25、函数式更新 30。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="useSharedState 响应式状态与函数式更新">
        <ActionButton
          label="验证 useSharedState Hook"
          disabled={state.phase === 'running'}
          onPress={() => void run(verify)}
        />
        {probeKey && (
          <SharedStateProbe
            stateKey={probeKey}
            onReady={(api) => {
              apiRef.current = api;
            }}
          />
        )}
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected={expected} />
      </Panel>
    </>
  );
}
