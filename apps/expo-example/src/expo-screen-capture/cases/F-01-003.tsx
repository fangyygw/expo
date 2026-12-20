import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { useState } from 'react';

import { ActionButton, DataRow, Panel } from '../../ui';

const HOOK_KEY = 'expo-screen-capture-case-hook';

function CaptureProtection() {
  ScreenCapture.usePreventScreenCapture(HOOK_KEY);
  return <DataRow label="保护组件" value="已挂载（usePreventScreenCapture 生效中）" />;
}

export default function CaptureHookCase() {
  const [mounted, setMounted] = useState(false);
  const { state, run } = useCaseResult();

  function toggleMount() {
    void run(async () => {
      if (!(await ScreenCapture.isAvailableAsync())) {
        throw new CaseConditionError('当前环境未提供屏幕捕获保护能力。');
      }
      const next = !mounted;
      setMounted(next);
      return next
        ? `已挂载保护组件（key=${HOOK_KEY}），请尝试系统截图确认受保护。`
        : `已卸载保护组件（key=${HOOK_KEY}），请再次系统截图确认已恢复。`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>未启用其他截图保护标签，设备可执行系统截图。</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>
            {'1. 点击「挂载保护」，确认保护组件变为已挂载。\n2. 执行系统截图，确认截图受保护（被阻止或呈隐私黑屏）。\n3. 点击「卸载保护」后再次系统截图，确认可正常截屏。'}
          </Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>前置可用性断言通过；挂载时截图受保护，卸载后恢复正常截图。</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="截图保护 Hook">
        {mounted ? <CaptureProtection /> : <DataRow label="保护组件" value="未挂载" />}
        <ActionButton
          label={mounted ? '卸载保护' : '挂载保护'}
          disabled={state.phase === 'running'}
          onPress={toggleMount}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          expected="挂载时截图受保护，卸载后恢复。"
          state={state}
          manual
          ready={state.phase === 'success'}
        />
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
