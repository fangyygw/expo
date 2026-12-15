import { useRouter } from 'expo-router';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, Note, palette } from '../ui';
import { additionalChecks, checks, execute } from './checks';

export function probeId(index: number) {
  return 'F-01-' + String(index + 1).padStart(3, '0');
}
export function CaseList({ moduleId }: { moduleId: string }) {
  const router = useRouter();
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.header}>
        {additionalChecks[moduleId] ? 'F-99 自动验证' : 'F-01 功能验证'}
      </Text>
      {(additionalChecks[moduleId] ?? checks[moduleId])!.map((probe, i) => {
        const id = additionalChecks[moduleId] ? 'F-99-001' : probeId(i);
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            testID={moduleId + '-' + id}
            style={styles.cell}
            onPress={() =>
              router.navigate({
                pathname: '/case/' + id,
                params: { module: moduleId, id, title: probe.name },
              })
            }>
            <Text style={styles.title}>
              {id} {probe.name}
            </Text>
            <Text style={styles.description}>{probe.expected}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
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
  header: { fontSize: 18, color: '#707986', marginBottom: 4 },
  title: { fontSize: 15, fontWeight: '600', color: palette.text },
  description: { fontSize: 13, lineHeight: 20, color: '#636E7D', marginTop: 7 },
  cell: { padding: 14, borderRadius: 10, backgroundColor: palette.surface },
});
