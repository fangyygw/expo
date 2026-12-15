import { CaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ActionButton, Panel } from '../../ui';

export default function RootWindowCase() {
  const router = useRouter();
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>当前应用提供根窗口观察窗。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>打开观察窗，点击不同色块，完成后点击重置。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>透明页面露出的根窗口底色与选中的色块一致。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="根窗口观察">
        <ActionButton label="打开根窗口观察窗" onPress={() => router.push('/root-view')} />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult expected="透明页面露出的根窗口底色与选中的色块一致。" manual />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: {
    gap: 4,
  },
  specHeading: {
    color: '#111827',
    fontSize: 13,
    fontWeight: '700',
  },
  specText: {
    color: '#4B5563',
    fontSize: 13,
    lineHeight: 20,
  },
});
