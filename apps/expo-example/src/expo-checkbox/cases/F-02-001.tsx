import Checkbox from 'expo-checkbox';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import { checkboxSpecStyles } from '../CheckboxCase';
import { checkboxCases } from '../config';
import { assertCondition } from '../helpers';

export default function CheckboxControlledToggleCase() {
  const spec = checkboxCases['F-02-001'];
  const { state, run } = useCaseResult();
  const [checked, setChecked] = useState(false);
  const [history, setHistory] = useState<boolean[]>([]);

  function verifySequence() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 复选框受控切换。');
      }
      if (history.length < 2) {
        throw new CaseConditionError(
          `当前仅记录到 ${String(history.length)} 次点击，请先连续点击上方复选框至少 2 次（false -> true -> false）再点击验证。`
        );
      }
      assertCondition(
        history[0] === true && history[1] === false,
        `onValueChange 前两次实参为 ${JSON.stringify(history.slice(0, 2))}，预期 [true, false]。`
      );
      return `onValueChange 回调序列=${JSON.stringify(history)}，受控往返 [true, false] 验证通过`;
    });
  }

  function resetCase() {
    setChecked(false);
    setHistory([]);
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
        <View style={styles.checkRow}>
          <Checkbox
            testID="chk-controlled-toggle"
            value={checked}
            color="#007AFF"
            style={styles.checkbox}
            onValueChange={(next) => {
              setChecked(next);
              setHistory(prev => [...prev, next]);
            }}
          />
          <Text style={styles.checkText}>
            点此复选框切换状态（当前：{checked ? '已选中 true' : '未选中 false'}）
          </Text>
        </View>
        <ActionRow>
          <ActionButton label={spec.action} onPress={verifySequence} />
          <ActionButton label="重置记录" tone="secondary" onPress={resetCase} />
        </ActionRow>
        <DataRow label="当前受控值" value={String(checked)} />
        <DataRow label="onValueChange 序列" value={history.length > 0 ? JSON.stringify(history) : '[]（尚未点击）'} />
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
  checkRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 6,
  },
  checkbox: {
    height: 28,
    width: 28,
  },
  checkText: {
    color: '#111827',
    flex: 1,
    fontSize: 14,
  },
});
