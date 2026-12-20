import { CaseConditionError, CaseResult, useCaseResult } from '@/src/registry';
import { StyleSheet, Text, View } from 'react-native';
import { ActionButton, ActionRow, Panel, palette } from '../../ui';
import { ExpoKeepAwakeTag, isAvailableAsync } from 'expo-keep-awake';

const expected = 'isAvailableAsync() 返回 true，默认标签常量为 ExpoKeepAwakeDefaultTag。';

export default function KeepAwakeAvailabilityCase() {
  const { state, run } = useCaseResult();
  const caseActions = [
    {
      label: '查询可用性',
      run: async () => {
        const available = await isAvailableAsync();
        if (!available) {
          throw new CaseConditionError('isAvailableAsync() → false，设备没有报告常亮能力。');
        }
        if (ExpoKeepAwakeTag !== 'ExpoKeepAwakeDefaultTag') {
          throw new Error(`ExpoKeepAwakeTag 常量异常：${String(ExpoKeepAwakeTag)}`);
        }
        return `isAvailableAsync() → ${available}；ExpoKeepAwakeTag="${ExpoKeepAwakeTag}"`;
      },
    },
  ];

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>前置条件</Text>
          <Text style={styles.specText}>{'使用真机，应用已加载 expo-keep-awake 模块。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>测试步骤</Text>
          <Text style={styles.specText}>{'1. 点击「查询可用性」。'}</Text>
          <Text style={styles.specText}>{'2. 查看 Result 中的可用性返回值与默认标签常量。'}</Text>
        </View>
        <View style={styles.specBlock}>
          <Text style={styles.specHeading}>预期结果</Text>
          <Text style={styles.specText}>{`• ${expected}`}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title="常亮能力">
        <ActionRow>
          {caseActions.map((action) => (
            <ActionButton
              key={action.label}
              label={action.label}
              disabled={state.phase === 'running'}
              onPress={() => void run(action.run)}
            />
          ))}
        </ActionRow>
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult expected={expected} state={state} />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  specBlock: { gap: 4 },
  specHeading: { color: palette.text, fontSize: 13, fontWeight: '700' },
  specText: { color: '#4B5563', fontSize: 13, lineHeight: 20 },
});
