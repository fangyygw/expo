import { useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, Text } from 'react-native';

import { CaseResult, useCaseResult } from '../../src/registry';
import { ActionButton, Panel } from '../../src/ui';
import { assertResult } from '../../src/validation/publicTypes';

export default function ScrollFixture() {
  const view = useRef<ScrollView>(null);
  const maximum = useRef(0);
  const offset = useRef(0);
  const { state, run } = useCaseResult();
  useScrollToTop(view);

  return (
    <>
      <Panel eyebrow="交互测试" title="重新选择当前标签">
        <Text>点击「滚动到 400」，然后再次点底部「滚动样例」标签。</Text>
        <ActionButton label="滚动到 400" onPress={() => view.current?.scrollTo({ y: 400, animated: false })} />
        <ActionButton label="核对滚动位置" onPress={() => void run(() => {
          assertResult(maximum.current >= 300 && offset.current <= 1, '没有观察到向下滚动后回到顶部。');
          return '最远位置 ' + maximum.current + '，当前位置 ' + offset.current;
        })} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult state={state} expected="列表先滚动至少 300，再回到位置 0。" />
      </Panel>
      <ScrollView
        ref={view}
        style={{ flex: 1, minHeight: 180 }}
        scrollEventThrottle={16}
        onScroll={(event) => {
          offset.current = event.nativeEvent.contentOffset.y;
          maximum.current = Math.max(maximum.current, offset.current);
        }}>
        {Array.from({ length: 32 }, (_, index) => (
          <Text key={index} style={{ padding: 16 }}>滚动样例行 {index + 1}</Text>
        ))}
      </ScrollView>
    </>
  );
}
