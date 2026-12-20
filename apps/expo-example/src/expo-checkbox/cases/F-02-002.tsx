import Checkbox from 'expo-checkbox';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { checkboxSpecStyles } from '../CheckboxCase';
import { checkboxCases } from '../config';
import { assertCondition } from '../helpers';

export default function CheckboxOnChangeAsymmetryCase() {
  const spec = checkboxCases['F-02-002'];
  const { state, run } = useCaseResult();
  const [checked, setChecked] = useState(false);
  const [valueChangeCount, setValueChangeCount] = useState(0);
  const [onChangeCount, setOnChangeCount] = useState(0);

  function verifyCallbacks() {
    void run(() => {
      if (Platform.OS === 'web') {
        throw new CaseConditionError('此用例用于验证原生平台（iOS / Android / HarmonyOS）复选框回调契约。');
      }
      if (valueChangeCount === 0) {
        throw new CaseConditionError('请先点击上方复选框至少 1 次，再点击「验证回调契约」。');
      }
      assertCondition(
        onChangeCount === 0,
        `原生实现预期 onChange 恒为 0，实际被触发 ${String(onChangeCount)} 次。`
      );
      return `onValueChange=${String(valueChangeCount)} 次，onChange=${String(onChangeCount)} 次（符合上游 ExpoCheckbox.tsx 原生实现语义）`;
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
        <Note>
          上游 ExpoCheckbox.tsx 在原生平台仅调用 onValueChange(!value)，onChange 属性仅在 Web 端触发。HarmonyOS 业务代码应统一使用 onValueChange。
        </Note>
        <View style={styles.checkRow}>
          <Checkbox
            testID="chk-onchange-asymmetry"
            value={checked}
            color="#007AFF"
            style={styles.checkbox}
            onValueChange={(next) => {
              setChecked(next);
              setValueChangeCount(count => count + 1);
            }}
            onChange={() => {
              setOnChangeCount(count => count + 1);
            }}
          />
          <Text style={styles.checkText}>点此复选框测试双回调绑定</Text>
        </View>
        <ActionRow>
          <ActionButton label={spec.action} onPress={verifyCallbacks} />
          <ActionButton
            label="重置计数"
            tone="secondary"
            onPress={() => {
              setChecked(false);
              setValueChangeCount(0);
              setOnChangeCount(0);
            }}
          />
        </ActionRow>
        <DataRow label="onValueChange 次数" value={String(valueChangeCount)} />
        <DataRow label="onChange 次数（原生应为 0）" value={String(onChangeCount)} />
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
