import { useLocalSearchParams } from 'expo-router';
import { Panel, Note } from '../../src/ui';
export default function Detail() {
  const { item } = useLocalSearchParams<{ item?: string }>();
  return (
    <Panel
      eyebrow="详情"
      title={item === 'B' ? '第二个项目' : item === 'A' ? '第一个项目' : '请从主栏选择项目'}>
      <Note>当前选择为 {item ?? '空'}，应与主栏最近一次点击相同。</Note>
    </Panel>
  );
}
