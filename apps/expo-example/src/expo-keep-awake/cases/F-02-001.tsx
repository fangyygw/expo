import { CaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useState } from 'react';

import { ActionButton, DataRow, Panel } from '../../ui';

function KeepAwakeHook() {
  useKeepAwake('expo-keep-awake-case-hook');
  return <DataRow label="常亮组件" value="已挂载" />;
}

export default function KeepAwakeHookCase() {
  const [mounted, setMounted] = useState(false);
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>系统已设置有限的自动熄屏时间，且没有其他常亮标签。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>挂载 Hook 后静置，卸载后再静置同样时长。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>挂载时保持常亮，卸载后恢复自动熄屏。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="常亮 Hook">
        {mounted ? <KeepAwakeHook /> : <DataRow label="常亮组件" value="未挂载" />}
        <ActionButton label={mounted ? '卸载常亮' : '挂载常亮'} onPress={() => setMounted(value => !value)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="挂载时保持常亮，卸载后恢复自动熄屏。" manual />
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
