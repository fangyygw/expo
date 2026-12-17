import Checkbox from 'expo-checkbox';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Panel } from '../../ui';
import { checkboxSpecStyles } from '../CheckboxCase';
import { checkboxCases } from '../config';

type OptionItem = {
  id: 'notify' | 'analytics' | 'offline' | 'locked';
  label: string;
  hint: string;
  color: string;
  disabled?: boolean;
};

const OPTIONS: readonly OptionItem[] = [
  { id: 'notify', label: '接收系统通知', hint: '开启或关闭系统通知提醒', color: '#007AFF' },
  { id: 'analytics', label: '匿名诊断日志', hint: '允许上传脱敏日志以协助排查问题', color: '#248A3D' },
  { id: 'offline', label: '离线缓存资源', hint: '在本地保留常用页面与静态资源', color: '#7C3AED' },
  { id: 'locked', label: '基础安全协议（必选禁用）', hint: '该项已锁定不可更改', color: '#007AFF', disabled: true },
];

export default function CheckboxFormAccessibilityCase() {
  const spec = checkboxCases['F-03-003'];
  const { state, run } = useCaseResult();
  const [selected, setSelected] = useState<Record<OptionItem['id'], boolean>>({
    notify: true,
    analytics: false,
    offline: true,
    locked: true,
  });

  const editableIds: ReadonlyArray<OptionItem['id']> = ['notify', 'analytics', 'offline'];

  function toggleOption(id: OptionItem['id']) {
    if (id === 'locked') return;
    setSelected(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function recordFormState() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 复选框表单与无障碍属性透传。');
      }
      const checkedLabels = OPTIONS.filter(item => selected[item.id]).map(item => item.label);
      return `已勾选 ${String(checkedLabels.length)} / ${String(OPTIONS.length)} 项（${checkedLabels.join('、')}），均配置 accessibilityRole="checkbox"、hitSlop 与自定义 label/hint`;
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
        <View style={styles.list}>
          {OPTIONS.map((item) => {
            const checked = selected[item.id];
            return (
              <Pressable
                key={item.id}
                disabled={item.disabled}
                style={styles.optionRow}
                onPress={() => toggleOption(item.id)}
              >
                <Checkbox
                  testID={`chk-form-${item.id}`}
                  value={checked}
                  disabled={item.disabled}
                  color={item.color}
                  hitSlop={10}
                  accessibilityLabel={item.label}
                  accessibilityHint={item.hint}
                  style={styles.checkbox}
                  onValueChange={next => setSelected(prev => ({ ...prev, [item.id]: next }))}
                />
                <View style={styles.optionTextWrap}>
                  <Text style={[styles.optionTitle, item.disabled && styles.optionTitleDisabled]}>
                    {item.label}
                  </Text>
                  <Text style={styles.optionMeta}>
                    {`role=checkbox · checked=${String(checked)} · disabled=${String(Boolean(item.disabled))}`}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <ActionRow>
          <ActionButton
            label="全选可编辑项"
            tone="secondary"
            onPress={() => setSelected(prev => ({
              ...prev,
              notify: true,
              analytics: true,
              offline: true,
            }))}
          />
          <ActionButton
            label="清空可编辑项"
            tone="secondary"
            onPress={() => setSelected(prev => ({
              ...prev,
              notify: false,
              analytics: false,
              offline: false,
            }))}
          />
          <ActionButton
            label="反选"
            tone="secondary"
            onPress={() => setSelected(prev => ({
              ...prev,
              notify: !prev.notify,
              analytics: !prev.analytics,
              offline: !prev.offline,
            }))}
          />
        </ActionRow>
        <ActionButton label={spec.action} onPress={recordFormState} />
        <DataRow
          label="可编辑项已选数"
          value={`${String(editableIds.filter(id => selected[id]).length)} / ${String(editableIds.length)}`}
        />
      </Panel>
      <Panel eyebrow="Result" title="执行结果">
        <CaseResult
          state={state}
          expected={spec.expected}
          manual
          ready={state.phase === 'success'}
        />
      </Panel>
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  optionRow: {
    alignItems: 'center',
    backgroundColor: '#F7F8FA',
    borderRadius: 10,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  checkbox: {
    borderRadius: 4,
    height: 22,
    width: 22,
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '600',
  },
  optionTitleDisabled: {
    color: '#98A2B3',
  },
  optionMeta: {
    color: '#667085',
    fontFamily: 'monospace',
    fontSize: 11,
  },
});
