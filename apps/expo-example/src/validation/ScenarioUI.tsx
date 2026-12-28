import { Text } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, Note, DataRow } from '../ui';
import { execute } from './checks';
import { scenarios } from './scenarios';

export function ScenarioCase({ moduleId, index }: { moduleId: string; index: number }) {
  const spec = scenarios[moduleId]![index]!;
  const { state, run } = useCaseResult();
  return (
    <>
      <Panel eyebrow="用例说明" title={spec.name}>
        <DataRow label="公开 API" value={spec.api} />
        <Text>前置条件</Text>
        <Note>{spec.precondition}</Note>
        <Text>测试步骤</Text>
        <Note>{spec.steps}</Note>
        <Text>预期结果</Text>
        <Note>{spec.expected}</Note>
      </Panel>
      <Panel eyebrow="交互测试" title="执行与复测">
        <ActionButton
          disabled={state.phase === 'running'}
          label={state.phase === 'idle' ? '运行用例' : '重新运行'}
          onPress={() => void run(() => execute(spec))}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={spec.expected} state={state} />
      </Panel>
    </>
  );
}
