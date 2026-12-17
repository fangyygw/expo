import { useLoaderData } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../src/registry';
import { ActionButton, Panel } from '../../src/ui';
import { assertResult } from '../../src/validation/publicTypes';

export async function loader() {
  return { label: 'Expo loader sample', count: 42 };
}

export default function LoaderFixture() {
  const data = useLoaderData<typeof loader>();
  const { state, run } = useCaseResult();
  function verify() {
    assertResult(data.label === 'Expo loader sample' && data.count === 42, 'Loader 返回的数据不匹配。');
    return JSON.stringify(data);
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 14 }}>
      <Panel eyebrow="交互测试" title="读取路由 Loader">
        <Text>使用本地样例，不发起网络请求。</Text>
        <ActionButton label="核对 Loader 数据" onPress={() => void run(verify)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected="label 为 Expo loader sample，count 为 42。" />
      </Panel>
    </ScrollView>
  );
}
