import Checkbox from 'expo-checkbox';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, Note, Panel } from '../../ui';
import { checkboxSpecStyles } from '../CheckboxCase';
import { checkboxCases } from '../config';

const COLOR_SWATCHES = [
  { id: 'blue', label: '品牌蓝', color: '#007AFF' },
  { id: 'green', label: '成功绿', color: '#248A3D' },
  { id: 'red', label: '警示红', color: '#D70015' },
  { id: 'purple', label: '主题紫', color: '#7C3AED' },
] as const;

export default function CheckboxColorVisualCase() {
  const spec = checkboxCases['F-03-001'];
  const { state, run } = useCaseResult();
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({
    blue: true,
    green: true,
    red: false,
    purple: true,
    noColorLight: true,
    noColorDark: true,
  });

  function toggle(key: string) {
    setCheckedMap(prev => ({ ...prev, [key]: !prev[key] }));
  }

  function recordStatus() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 复选框颜色表现。');
      }
      const checkedKeys = Object.entries(checkedMap)
        .filter(([, value]) => value)
        .map(([key]) => key);
      return `已核对自定义 color 与默认配色示例，当前选中项：${checkedKeys.join(', ') || '无'}`;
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
          上游默认选中色仅定义了 ios / android 键，在 HarmonyOS 上为 undefined（选中后透明底+白勾）；显式传入 color 后可呈现清晰的彩色底框与白色对勾。
        </Note>
        <View style={styles.swatchRow}>
          {COLOR_SWATCHES.map(item => (
            <View key={item.id} style={styles.swatchCard}>
              <Checkbox
                testID={`chk-color-${item.id}`}
                value={Boolean(checkedMap[item.id])}
                color={item.color}
                style={styles.checkbox}
                onValueChange={() => toggle(item.id)}
              />
              <Text style={styles.swatchLabel}>{item.label}</Text>
              <Text style={styles.swatchHex}>{item.color}</Text>
            </View>
          ))}
        </View>
        <View style={styles.compareRow}>
          <View style={styles.lightSurface}>
            <Checkbox
              testID="chk-nocolor-light"
              value={Boolean(checkedMap.noColorLight)}
              style={styles.checkbox}
              onValueChange={() => toggle('noColorLight')}
            />
            <Text style={styles.lightLabel}>无 color（浅底）</Text>
          </View>
          <View style={styles.darkSurface}>
            <Checkbox
              testID="chk-nocolor-dark"
              value={Boolean(checkedMap.noColorDark)}
              style={styles.checkbox}
              onValueChange={() => toggle('noColorDark')}
            />
            <Text style={styles.darkLabel}>无 color（深底显白勾）</Text>
          </View>
        </View>
        <ActionRow>
          <ActionButton label={spec.action} onPress={recordStatus} />
          <ActionButton
            label="全部切换"
            tone="secondary"
            onPress={() => {
              setCheckedMap((prev) => {
                const nextValue = !prev.blue;
                return {
                  blue: nextValue,
                  green: nextValue,
                  red: nextValue,
                  purple: nextValue,
                  noColorLight: nextValue,
                  noColorDark: nextValue,
                };
              });
            }}
          />
        </ActionRow>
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
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatchCard: {
    alignItems: 'center',
    backgroundColor: '#F7F8FA',
    borderRadius: 10,
    gap: 6,
    minWidth: 74,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  checkbox: {
    height: 24,
    width: 24,
  },
  swatchLabel: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '600',
  },
  swatchHex: {
    color: '#667085',
    fontFamily: 'monospace',
    fontSize: 10,
  },
  compareRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  lightSurface: {
    alignItems: 'center',
    backgroundColor: '#F7F8FA',
    borderColor: '#E5E5EA',
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  darkSurface: {
    alignItems: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 10,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  lightLabel: {
    color: '#374151',
    fontSize: 12,
  },
  darkLabel: {
    color: '#F9FAFB',
    fontSize: 12,
  },
});
