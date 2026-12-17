import { CaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { useState } from 'react';

import { ActionButton, DataRow, Panel } from '../../ui';

function CaptureProtection() {
  usePreventScreenCapture('expo-screen-capture-case-hook');
  return <DataRow label="保护组件" value="已挂载" />;
}

export default function CaptureHookCase() {
  const [mounted, setMounted] = useState(false);
  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>未启用其他截图保护。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>挂载保护后尝试截图，卸载后重试。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>挂载时截图受保护，卸载后恢复。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="截图保护 Hook">
        {mounted ? <CaptureProtection /> : <DataRow label="保护组件" value="未挂载" />}
        <ActionButton label={mounted ? '卸载保护' : '挂载保护'} onPress={() => setMounted(value => !value)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected="挂载时截图受保护，卸载后恢复。" manual />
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
