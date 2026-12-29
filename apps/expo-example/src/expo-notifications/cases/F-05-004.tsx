import * as API from 'expo-notifications';
import { useState } from 'react';
import { Platform, Text } from 'react-native';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected =
  '未输入有效 projectId（或 HarmonyOS 未填自定义 HTTPS 注册端点）时提示条件不满足；配置齐全时返回 type="expo" 且非空 data。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [project, setProject] = useState('');
  const [endpoint, setEndpoint] = useState('');

  async function verify() {
    const projectId = project.trim();
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(projectId)) {
      throw new CaseConditionError(
        `请输入有权使用的测试 EAS projectId（UUID 格式）；如需验证未配置端点时的提前拒绝，请运行 F-07-002。`
      );
    }
    const rawEndpoint = endpoint.trim();
    const url = rawEndpoint || 'https://exp.host/--/api/v2/push/getExpoPushToken';
    if (!/^https:\/\/[A-Za-z0-9.-]+(?::\d{1,5})?(?:\/[A-Za-z0-9._~/-]+)*$/.test(url)) {
      throw new CaseConditionError('端点应为不含凭据或查询参数的 HTTPS 地址。');
    }
    let result: API.ExpoPushToken;
    try {
      result = await API.getExpoPushTokenAsync({ projectId, url });
    } catch (error) {
      const code = (error as { code?: string })?.code;
      const msg = error instanceof Error ? error.message : String(error);
      if (
        code === 'ERR_PUSH_NOT_CONFIGURED' ||
        code === 'ERR_PUSH_UNAVAILABLE' ||
        code === 'ERR_PUSH_NETWORK' ||
        /pushKitEnabled|aps-environment|not supported in the simulator|FirebaseApp is not initialized|googleServicesFile|Firebase Messaging|FIS_AUTH_ERROR/i.test(
          msg
        )
      ) {
        throw new CaseConditionError(`当前宿主（${Platform.OS}）推送服务未配置或受限：${msg}`);
      }
      throw new Error(`测试推送端点注册失败（${code ?? 'UNKNOWN'}）：${msg}`);
    }
    assertResult(
      result.type === 'expo' && typeof result.data === 'string' && result.data.length > 0,
      `返回 Expo 推送标识结构异常：type=${String(result.type)}`
    );
    return '已取得 Expo 推送标识（type=expo，不显示原始内容）。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'仅使用专用测试包和有权操作的测试推送项目；未配置端点时的提前拒绝由 F-07-002 覆盖。用例不会展示令牌内容。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 在 iOS / Android / HarmonyOS 填写测试 EAS projectId（HarmonyOS 需另填有权调用的 HTTPS 注册端点）。'}</Text>
        <Text>{'2. 点击「使用测试项目领取 Expo 推送标识」，在「执行结果」核对返回状态。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="使用测试项目领取 Expo 推送标识">
        <Field label="测试 EAS projectId" value={project} onChangeText={setProject} />
        <Field label="测试注册端点（可选，HTTPS）" value={endpoint} onChangeText={setEndpoint} />
        <ActionButton
          label="使用测试项目领取 Expo 推送标识"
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
