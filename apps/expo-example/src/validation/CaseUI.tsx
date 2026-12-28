import { Text, StyleSheet } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, Note, palette } from '../ui';
import { additionalChecks, checks, execute } from './checks';

export function ProbeCase({ moduleId, index }: { moduleId: string; index: number }) {
  const { state, run } = useCaseResult();
  const probe = (additionalChecks[moduleId] ?? checks[moduleId])![index]!;
  return (
    <>
      <Panel eyebrow="用例说明" title={probe.name}>
        <Text style={styles.title}>前置条件</Text>
        <Note>使用当前真机示例，保持应用在前台。本项不会主动申请新权限。</Note>
        <Text style={styles.title}>测试步骤</Text>
        <Note>点击运行用例，观察{probe.name}的实际输出。改变设备条件后可再次运行并比较结果。</Note>
        <Text style={styles.title}>预期结果</Text>
        <Note>{probe.expected}</Note>
      </Panel>
      <Panel eyebrow="交互测试">
        <ActionButton
          label="运行用例"
          disabled={state.phase === 'running'}
          onPress={() => void run(() => execute(probe))}
        />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult expected={probe.expected} state={state} />
      </Panel>
    </>
  );
}
const styles = StyleSheet.create({
  title: { fontSize: 15, fontWeight: '600', color: palette.text },
});
