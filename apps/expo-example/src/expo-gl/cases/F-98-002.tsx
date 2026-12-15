import { GLCaseLayout } from '../GLCase';
import { glCases } from '../config';
import { useCaseResult } from '../../registry';
import { ActionButton, Note } from '../../ui';
import { verifyTextureUpload } from '../../validation/glChecks';

export default function TextureUploadCase() {
  const { run, state } = useCaseResult();
  const spec = glCases['F-98-002'];
  return (
    <GLCaseLayout spec={spec} state={state}>
      <Note>本用例使用合成帧，不请求摄像头权限。</Note>
      <ActionButton
        disabled={state.phase === 'running'}
        label={spec.action}
        onPress={() => void run(verifyTextureUpload)}
      />
    </GLCaseLayout>
  );
}
