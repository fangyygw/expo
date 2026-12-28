import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import { useCaseResult } from '../../registry';
import { ActionButton, Note } from '../../ui';
import { verifyChunkedSnapshot } from '../../validation/glChecks';

export default function ChunkedSnapshotCase() {
  const { run, state } = useCaseResult();
  const spec = glCases['F-04-001'];
  return (
    <GLCaseLayout spec={spec} state={state}>
      <Note>截图及裁剪结果仅用于本次检查，测试完成后自动删除。</Note>
      <ActionButton
        disabled={state.phase === 'running'}
        label={spec.action}
        onPress={() => void run(verifyChunkedSnapshot)}
      />
    </GLCaseLayout>
  );
}
