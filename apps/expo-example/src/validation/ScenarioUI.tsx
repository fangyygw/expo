import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { CaseResult, useCaseResult } from '../registry';
import { ActionButton, Panel, Note, DataRow } from '../ui';
import { execute } from './checks';
import { scenarios, caseId } from './scenarios';

const groupedScenarioModules = new Set([
  'expo',
  'expo-app-metrics',
  'expo-application',
  'expo-audio',
  'expo-battery',
  'expo-blob',
  'expo-camera',
  'expo-crypto',
  'expo-device',
  'expo-file-system',
  'expo-image-picker',
  'expo-linking',
  'expo-localization',
  'expo-location',
  'expo-modules-core',
  'expo-network',
  'expo-notifications',
  'expo-router',
  'expo-secure-store',
  'expo-sensors',
  'expo-sharing',
  'expo-sms',
  'expo-sqlite',
  'expo-standard-web-crypto',
  'expo-task-manager',
  'expo-video',
]);

export function ScenarioList({ moduleId }: { moduleId: string }) {
  const list = scenarios[moduleId];
  const router = useRouter();
  if (!list || groupedScenarioModules.has(moduleId)) return null;
  return (
    <View style={{ gap: 8, marginVertical: 12 }}>
      <Text style={{ fontSize: 18, fontWeight: '600', color: '#687482' }}>
        F-12 公开接口断言（{list.length}）
      </Text>
      {list.map((item, i) => {
        const id = caseId(i);
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            testID={moduleId + '-' + id}
            style={({ pressed }) => ({
              backgroundColor: '#fff',
              padding: 12,
              borderRadius: 8,
              opacity: pressed ? 0.7 : 1,
            })}
            onPress={() =>
              router.navigate({
                pathname: '/case/[id]',
                params: { id, title: item.name, module: moduleId },
              })
            }>
            <Text style={{ fontSize: 15, color: '#333' }}>
              {id} {item.name}
            </Text>
            <Text style={{ color: '#636E7D', fontSize: 13, marginTop: 5 }}>{item.api}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function ScenarioCase({ moduleId, index }: { moduleId: string; index: number }) {
  const spec = scenarios[moduleId]![index]!;
  const { state, run } = useCaseResult();
  return (
    <>
      <Panel eyebrow="用例说明" title={spec.name}>
        <DataRow label="公开 API" value={spec.api} />
        <Text>前置条件</Text>
        <Note>{spec.precondition}</Note>
        <Text>测试步骤</Text>
        <Note>{spec.steps}</Note>
        <Text>预期结果</Text>
        <Note>{spec.expected}</Note>
      </Panel>
      <Panel eyebrow="交互测试" title="执行与复测">
        <ActionButton
          disabled={state.phase === 'running'}
          label={state.phase === 'idle' ? '运行用例' : '重新运行'}
          onPress={() => void run(() => execute(spec))}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={spec.expected} state={state} />
      </Panel>
    </>
  );
}
