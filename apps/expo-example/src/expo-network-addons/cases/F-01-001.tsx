import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { checks, execute } from '../../validation/checks';

const expected =
  '默认导出为空对象 {}，与上游 SDK 57 一致（Android 端通过 Gradle 插件为 OkHttp 注入 Zstd/Brotli/Gzip 压缩拦截器，无运行时 JS API）。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {'iOS / Android / HarmonyOS 三端通用；上游 expo-network-addons 仅提供 Android Gradle 插件，不导出运行时 JS API。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「校验模块默认导出」。'}</Text>
        <Text>{'2. 在 Result 确认默认导出为空对象 {} 且无额外自定义接口。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="校验默认导出与平台适用性">
        <ActionButton
          label="校验模块默认导出"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(checks['expo-network-addons']![0]!))}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}
