import { useState } from 'react';
import { Platform, Text } from 'react-native';
import * as API from 'expo-notifications';

import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Field, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';

const expected = 'HarmonyOS 未配置端点时提前拒绝（ERR_PUSH_NOT_CONFIGURED）；iOS / Android 缺少有效 projectId 时提示条件不满足；配置齐全时返回非空 Expo 推送标识。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const [project, setProject] = useState('');
  const [endpoint, setEndpoint] = useState('');
  async function verify() {
    if (String(Platform.OS) === 'harmony' && !endpoint.trim()) {
      try {
        await API.getExpoPushTokenAsync();
      } catch (error) {
        assertResult((error as { code?: string })?.code === 'ERR_PUSH_NOT_CONFIGURED', '没有返回端点缺失错误。');
        return '端点缺失被提前拒绝，未请求设备令牌。';
      }
      throw new Error('未配置端点却没有拒绝。');
    }
    const projectId = project.trim();
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(projectId)) throw new CaseConditionError('输入有权使用的测试 EAS projectId。');
    const url = endpoint.trim() || 'https://exp.host/--/api/v2/push/getExpoPushToken';
    if (!/^https:\/\/[A-Za-z0-9.-]+(?::\d{1,5})?(?:\/[A-Za-z0-9._~/-]+)*$/.test(url)) {
      throw new CaseConditionError('端点应为不含凭据或查询参数的 HTTPS 地址。');
    }
    let result: API.ExpoPushToken;
    try {
      result = await API.getExpoPushTokenAsync({ projectId, url });
    } catch {
      throw new Error('测试推送端点注册失败，请核对专用测试包、服务和项目配置。');
    }
    assertResult(typeof result.data === 'string' && result.data.length > 0, '没有返回 Expo 推送标识。');
    return '已取得 Expo 推送标识，不显示其内容。';
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{"仅使用专用测试包和有权操作的测试推送项目。用例不会展示推送标识内容。"}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>1. HarmonyOS 可先留空「测试注册端点」，点击按钮验证缺少配置时提前拒绝（ERR_PUSH_NOT_CONFIGURED）。</Text>
        <Text>2. 验证真实注册时在 iOS / Android / HarmonyOS 填写测试 EAS projectId（HarmonyOS 需另填有权调用的 Push Kit 测试注册端点），点击后设备推送标识将提交到该服务。</Text>
        <Text>3. 在「执行结果」核对返回状态。</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title={"使用测试项目领取 Expo 推送标识"}>
        <Field label="测试 EAS projectId" value={project} onChangeText={setProject} />
        <Field label="测试注册端点" value={endpoint} onChangeText={setEndpoint} />
        <ActionButton
          label={"使用测试项目领取 Expo 推送标识"}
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
