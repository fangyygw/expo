import Checkbox from 'expo-checkbox';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import { checkboxSpecStyles } from '../CheckboxCase';
import { checkboxCases } from '../config';
import { assertCondition } from '../helpers';

export default function CheckboxDisabledCase() {
  const spec = checkboxCases['F-02-003'];
  const { state, run } = useCaseResult();
  const [touchCount, setTouchCount] = useState(0);
  const [blockedCalls, setBlockedCalls] = useState(0);

  function verifyDisabled() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 复选框禁用态拦截。');
      }
      if (touchCount === 0) {
        throw new CaseConditionError('请先点击上方任意一个禁用态复选框，确认触摸计数 >= 1 后再验证。');
      }
      assertCondition(
        blockedCalls === 0,
        `禁用态复选框不应触发 onValueChange，实际触发 ${String(blockedCalls)} 次。`
      );
      return `外层捕获触摸 ${String(touchCount)} 次，disabled 复选框 onValueChange 触发 0 次，拦截有效`;
    });
  }

  return (
    <>
      <Panel eyebrow="用例说明">
        <View style={checkboxSpecStyles.specBlock}>
          <Text style={checkboxSpecStyles.specHeading}>前置条件</Text>
          <Text style={checkboxSpecStyles.specText}>{spec.precondition}</Text>
        </View>
        <View style={checkboxSpecStyles.specBlock}>
          <Text style={checkboxSpecStyles.specHeading}>测试步骤</Text>
          <Text style={checkboxSpecStyles.specText}>{spec.steps}</Text>
        </View>
        <View style={checkboxSpecStyles.specBlock}>
          <Text style={checkboxSpecStyles.specHeading}>预期结果</Text>
          <Text style={checkboxSpecStyles.specText}>{spec.expected}</Text>
        </View>
      </Panel>
      <Panel eyebrow="交互测试" title={spec.title}>
        <View style={styles.row}>
          <View
            style={styles.touchBox}
            onTouchStart={() => setTouchCount(count => count + 1)}
          >
            <Checkbox
              testID="chk-disabled-unchecked"
              disabled
              value={false}
              style={styles.checkbox}
              onValueChange={() => setBlockedCalls(count => count + 1)}
            />
            <Text style={styles.itemLabel}>禁用 + 未选中</Text>
          </View>
          <View
            style={styles.touchBox}
            onTouchStart={() => setTouchCount(count => count + 1)}
          >
            <Checkbox
              testID="chk-disabled-checked"
              disabled
              value
              style={styles.checkbox}
              onValueChange={() => setBlockedCalls(count => count + 1)}
            />
            <Text style={styles.itemLabel}>禁用 + 已选中</Text>
          </View>
        </View>
        <ActionRow>
          <ActionButton label={spec.action} onPress={verifyDisabled} />
          <ActionButton
            label="重置计数"
            tone="secondary"
            onPress={() => {
              setTouchCount(0);
              setBlockedCalls(0);
            }}
          />
        </ActionRow>
        <DataRow label="容器捕获触摸次数" value={String(touchCount)} />
        <DataRow label="onValueChange 触发次数（应为 0）" value={String(blockedCalls)} />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 6,
  },
  touchBox: {
    alignItems: 'center',
    backgroundColor: '#F7F8FA',
    borderColor: '#E5E5EA',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  checkbox: {
    height: 24,
    width: 24,
  },
  itemLabel: {
    color: '#4B5563',
    fontSize: 13,
  },
});
