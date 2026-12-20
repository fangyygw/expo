import { useRef, useState } from 'react';
import { Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../registry';
import { ActionButton, DataRow, Panel } from '../../ui';
import { assertResult } from '../../validation/publicTypes';
import { WrappedMetricsSample } from '../MetricsSample';

const expected = '包装后的组件仍然收到并展示传入的字符串。';

export default function TestCase() {
  const { state, run } = useCaseResult();
  const observed = useRef('');
  const [mountedLabel, setMountedLabel] = useState('等待样例挂载…');
  const label = 'Expo App Metrics Demo';

  async function verify() {
    assertResult(observed.current === label, '包装组件没有成功挂载或没有转发属性。');
    return `AppMetricsRoot.wrap(Sample) 挂载成功\n透传内容：${observed.current}`;
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <Text style={{ fontWeight: '700' }}>前置条件</Text>
        <Text>{'使用配备 ExpoAppMetrics 原生模块的独立 Demo。请勿在生产应用运行。'}</Text>
        <Text style={{ fontWeight: '700' }}>测试步骤</Text>
        <Text>{'1. 进入用例，页面加载通过 AppMetricsRoot.wrap 包装的样例组件。'}</Text>
        <Text>{'2. 在「交互测试」看到「Expo App Metrics Demo」后，点击「验证根组件包装」，查看「执行结果」。'}</Text>
        <Text style={{ fontWeight: '700' }}>预期结果</Text>
        <Text>{expected}</Text>
      </Panel>
      <Panel eyebrow="交互测试" title="验证根组件包装">
        <WrappedMetricsSample
          label={label}
          onReady={(value) => {
            observed.current = value;
            setMountedLabel(value);
          }}
        />
        <DataRow label="已接收属性" value={mountedLabel} />
        <ActionButton
          label="验证根组件包装"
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
