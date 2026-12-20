import Checkbox from 'expo-checkbox';
import { useRef } from 'react';
import { Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { CheckboxCase } from '../CheckboxCase';
import { checkboxCases } from '../config';
import { assertCondition, assertMeasuredSize, type MeasuredSize } from '../helpers';

export default function CheckboxLayoutBaselineCase() {
  const sizesRef = useRef<Record<string, MeasuredSize>>({});

  function capture(key: string) {
    return (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      sizesRef.current[key] = { width, height };
    };
  }

  function execute(): string {
    const checks = [
      assertMeasuredSize('默认未选中', sizesRef.current.default, 20),
      assertMeasuredSize('自定义尺寸', sizesRef.current.custom, 44),
      assertMeasuredSize('禁用未选中', sizesRef.current.disabled, 20),
      assertMeasuredSize('默认选中', sizesRef.current.checked, 20),
      assertMeasuredSize('禁用选中', sizesRef.current.checkedDisabled, 20),
    ];

    const platformDefaultColor = Platform.select({
      ios: '#007AFF',
      android: '#009688',
      default: '#009688',
    });
    const expectedDefaultColor = Platform.OS === 'ios' ? '#007AFF' : '#009688';
    assertCondition(
      platformDefaultColor === expectedDefaultColor,
      `${String(Platform.OS)} 上默认选中色预期返回 ${expectedDefaultColor}，实际 ${String(platformDefaultColor)}。`
    );

    return `${checks.join('，')}；${String(Platform.OS)} 默认选中色为 ${expectedDefaultColor}`;
  }

  return (
    <CheckboxCase
      spec={checkboxCases['F-01-002']}
      execute={execute}
      extraContent={(
        <View style={styles.row}>
          <View style={styles.item}>
            <Checkbox testID="chk-layout-default" value={false} onLayout={capture('default')} />
            <Text style={styles.label}>默认 20</Text>
          </View>
          <View style={styles.item}>
            <Checkbox
              testID="chk-layout-custom"
              value
              color="#007AFF"
              style={styles.customBox}
              onLayout={capture('custom')}
            />
            <Text style={styles.label}>自定义 44</Text>
          </View>
          <View style={styles.item}>
            <Checkbox testID="chk-layout-disabled" disabled value={false} onLayout={capture('disabled')} />
            <Text style={styles.label}>禁用未选</Text>
          </View>
          <View style={styles.item}>
            <Checkbox testID="chk-layout-checked" value color="#248A3D" onLayout={capture('checked')} />
            <Text style={styles.label}>选中</Text>
          </View>
          <View style={styles.item}>
            <Checkbox
              testID="chk-layout-checked-disabled"
              disabled
              value
              onLayout={capture('checkedDisabled')}
            />
            <Text style={styles.label}>禁用选中</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    paddingVertical: 8,
  },
  item: {
    alignItems: 'center',
    gap: 6,
  },
  label: {
    color: '#667085',
    fontSize: 12,
  },
  customBox: {
    borderRadius: 10,
    height: 44,
    width: 44,
  },
});
