import { Text } from 'react-native';
import * as API from 'expo-app-metrics';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { requireNativeMetrics, demoEventName, readDemoLog } from '../metricsChecks';

const expected =
  '设置时日志自动合并全局属性且单条属性可覆盖同名全局键；清除后写入的日志不含全局属性。';

export default function TestCase() {
  const { state, run } = useCaseResult();

  async function verify() {
    requireNativeMetrics();
    const first = demoEventName();
    const second = first + '-after-clear';
    API.default.setGlobalAttributes({ expoDemo: 'global', expoShared: 'from-global' });
    let mergedAttributes: Record<string, unknown> | null | undefined;
    try {
      API.default.logEvent(first, { attributes: { expoShared: 'from-event' } });
      const withContext = await readDemoLog(first);
      mergedAttributes = withContext.attributes;
      assertResult(withContext.attributes?.expoDemo === 'global', '未记录全局测试属性 expoDemo。');
      assertResult(
        withContext.attributes?.expoShared === 'from-event',
        '单条事件属性未覆盖同名全局属性 expoShared。'
      );
    } finally {
      API.default.setGlobalAttributes(null);
    }
    API.default.logEvent(second);
    const cleared = await readDemoLog(second);
    assertResult(cleared.attributes?.expoDemo === undefined, '清除后仍有全局测试属性 expoDemo。');
    assertResult(cleared.attributes?.expoShared === undefined, '清除后仍有全局测试属性 expoShared。');
    return [
      `1. 设置全局属性并写入事件：${JSON.stringify(mergedAttributes)}`,
      `2. 校验结果：全局键 expoDemo=global 保留，冲突键 expoShared=from-event 覆盖生效`,
      `3. 清除全局属性后再写入事件：${JSON.stringify(cleared.attributes ?? {})}`,
    ].join('\n');
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>
          {
            '使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。会暂时设置全局属性并在 finally 中恢复为空。'
          }
        </Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 点击「核对全局测试属性」。'}</Text>
        <Text>
          {'2. 程序设置全局属性后写入带覆盖键的日志，随后清空全局属性再写一条日志，查看「执行结果」。'}
        </Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="核对全局测试属性">
        <ActionButton
          label="核对全局测试属性"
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
