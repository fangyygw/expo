import Checkbox from 'expo-checkbox';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { ActionButton, ActionRow, DataRow, Note, Panel } from '../../ui';
import { checkboxSpecStyles } from '../CheckboxCase';
import { checkboxCases } from '../config';
import { assertMeasuredSize, type MeasuredSize } from '../helpers';

const SIZE_SPECS = [
  { id: 's16', label: '16×16', size: 16, radius: 2 },
  { id: 's20', label: '20×20 默认', size: 20, radius: 2 },
  { id: 's32', label: '32×32 圆角', size: 32, radius: 8 },
  { id: 's44', label: '44×44 圆形', size: 44, radius: 22 },
] as const;

export default function CheckboxSizeAndStyleVisualCase() {
  const spec = checkboxCases['F-03-002'];
  const { state, run } = useCaseResult();
  const [checked, setChecked] = useState(true);
  const sizesRef = useRef<Record<string, MeasuredSize>>({});
  const [layoutText, setLayoutText] = useState('尚未读取');

  function capture(key: string) {
    return (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      sizesRef.current[key] = { width, height };
    };
  }

  function inspectLayouts() {
    void run(() => {
      if (String(Platform.OS) !== 'harmony') {
        throw new CaseConditionError('此用例用于验证 HarmonyOS 复选框尺寸与样式覆盖。');
      }
      const results = SIZE_SPECS.map(item => assertMeasuredSize(item.id, sizesRef.current[item.id], item.size));
      const summary = results.join(', ');
      setLayoutText(summary);
      return `实测尺寸全部匹配：${summary}；请目检对勾缩放比例与 color+disabled 灰态叠加效果`;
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
          在 ExpoCheckbox.tsx 样式数组中，disabled 与 checkedAndDisabled 位于 color 之后，因此同时设置 color 与 disabled 时视觉呈现禁用灰态。
        </Note>
        <View style={styles.row}>
          {SIZE_SPECS.map(item => (
            <View key={item.id} style={styles.item}>
              <Checkbox
                testID={`chk-size-${item.id}`}
                value={checked}
                color="#007AFF"
                style={{ width: item.size, height: item.size, borderRadius: item.radius }}
                onValueChange={setChecked}
                onLayout={capture(item.id)}
              />
              <Text style={styles.label}>{item.label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.row}>
          <View style={styles.item}>
            <Checkbox
              testID="chk-color-disabled-off"
              disabled
              value={false}
              color="#D70015"
              style={styles.mediumBox}
            />
            <Text style={styles.label}>color+禁用未选</Text>
          </View>
          <View style={styles.item}>
            <Checkbox
              testID="chk-color-disabled-on"
              disabled
              value
              color="#D70015"
              style={styles.mediumBox}
            />
            <Text style={styles.label}>color+禁用选中</Text>
          </View>
        </View>
        <ActionRow>
          <ActionButton label={spec.action} onPress={inspectLayouts} />
          <ActionButton
            label={checked ? '全部取消选中' : '切换全选'}
            tone="secondary"
            onPress={() => setChecked(prev => !prev)}
          />
        </ActionRow>
        <DataRow label="onLayout 实测读数" value={layoutText} />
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
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    paddingVertical: 6,
  },
  item: {
    alignItems: 'center',
    gap: 6,
  },
  mediumBox: {
    borderRadius: 6,
    height: 28,
    width: 28,
  },
  label: {
    color: '#4B5563',
    fontSize: 12,
  },
});
