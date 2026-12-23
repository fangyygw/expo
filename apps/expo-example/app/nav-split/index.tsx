import { useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Panel, Note } from '../../src/ui';
export default function Detail() {
  const { item } = useLocalSearchParams<{ item?: string }>();
  const detail = (
    <Panel
      eyebrow="详情"
      title={item === 'B' ? '第二个项目' : item === 'A' ? '第一个项目' : '请从主栏选择项目'}>
      <Note>当前选择为 {item ?? '空'}，应与主栏最近一次点击相同。</Note>
    </Panel>
  );
  // On compact iPhones the native back button overlays the detail column.
  return Platform.OS === 'ios' ? (
    <SafeAreaView edges={['top']} style={{ paddingTop: 56 }}>{detail}</SafeAreaView>
  ) : detail;
}
