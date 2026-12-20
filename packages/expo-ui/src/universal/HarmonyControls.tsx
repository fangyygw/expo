import { requireNativeView } from 'expo';
import { useEffect } from 'react';
import { Pressable, Text as RNText, View, ScrollView as RNScrollView } from 'react-native';
import type { UniversalBaseProps, UniversalAlignment } from './types';
import type { ColumnProps } from './Column/types';
import type { RowProps } from './Row/types';
import type { TextProps } from './Text/types';
import type { ButtonProps } from './Button/types';
import type { SliderProps } from './Slider/types';
import type { SwitchProps } from './Switch/types';
import type { CheckboxProps } from './Checkbox/types';
import type { ScrollViewProps } from './ScrollView/types';
import type { UniversalHostProps } from './Host/types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');
function useLifecycle({ onAppear, onDisappear }: UniversalBaseProps) {
  useEffect(() => {
    onAppear?.();
    return () => onDisappear?.();
  }, []);
}
function alignment(value?: UniversalAlignment): 'flex-start' | 'flex-end' | 'center' {
  return value === 'center' ? 'center' : value === 'end' ? 'flex-end' : 'flex-start';
}
export function Host({
  children,
  style,
  onLayout,
  onLayoutContent,
  layoutDirection,
  testID,
}: UniversalHostProps) {
  return (
    <View
      testID={testID}
      style={[
        layoutDirection
          ? { direction: layoutDirection === 'rightToLeft' ? 'rtl' : 'ltr' }
          : undefined,
        style,
      ]}
      onLayout={(e) => {
        onLayout?.(e);
        onLayoutContent?.({ nativeEvent: e.nativeEvent.layout });
      }}>
      {children}
    </View>
  );
}
function Group(props: (ColumnProps | RowProps) & { row?: boolean }) {
  useLifecycle(props);
  if (props.hidden) return null;
  const style = [
    {
      flexDirection: props.row ? ('row' as const) : ('column' as const),
      alignItems: alignment(props.alignment),
      gap: props.spacing ?? 0,
    },
    props.style,
  ];
  return props.onPress ? (
    <Pressable
      testID={props.testID}
      disabled={props.disabled}
      style={style}
      onPress={props.onPress}>
      {props.children}
    </Pressable>
  ) : (
    <View testID={props.testID} style={style}>
      {props.children}
    </View>
  );
}
export function Column(props: ColumnProps) {
  return <Group {...props} />;
}
export function Row(props: RowProps) {
  return <Group {...props} row />;
}
export function Text(props: TextProps) {
  useLifecycle(props);
  if (props.hidden) return null;
  return (
    <RNText
      testID={props.testID}
      numberOfLines={props.numberOfLines}
      onPress={props.onPress}
      disabled={props.disabled}
      style={[props.style, props.textStyle]}>
      {props.children}
    </RNText>
  );
}
export function Button(props: ButtonProps) {
  useLifecycle(props);
  if (props.hidden) return null;
  if (props.children != null || props.variant === 'text' || props.variant === 'outlined') {
    return (
      <Pressable
        accessibilityRole="button"
        testID={props.testID}
        style={[
          { padding: 10, borderWidth: props.variant === 'outlined' ? 1 : 0, borderRadius: 8 },
          props.style,
        ]}
        onPress={props.onPress}
        disabled={props.disabled}>
        {typeof props.children === 'string' || props.children == null ? (
          <RNText>{props.children ?? props.label}</RNText>
        ) : (
          props.children
        )}
      </Pressable>
    );
  }
  return (
    <Control
      kind="button"
      testID={props.testID}
      label={props.label}
      disabled={props.disabled}
      style={[{ width: 160, height: 44 }, props.style]}
      onPress={props.onPress}
    />
  );
}
export function Slider({
  value,
  min = 0,
  max = 1,
  step,
  disabled,
  testID,
  onValueChange,
}: SliderProps) {
  return (
    <Control
      kind="slider"
      value={value}
      min={min}
      max={max}
      step={step ?? (max - min) / 1000}
      testID={testID}
      style={{ width: '100%', height: 44 }}
      disabled={disabled}
      onValueChange={({ nativeEvent }: { nativeEvent: number }) => onValueChange(nativeEvent)}
    />
  );
}
function Toggle({
  kind,
  value,
  label,
  disabled,
  testID,
  onValueChange,
}: SwitchProps & { kind: string }) {
  return (
    <Control
      kind={kind}
      label={label}
      disabled={disabled}
      testID={testID}
      value={Number(value)}
      style={{ width: label ? 200 : 60, height: 44 }}
      onValueChange={({ nativeEvent }: { nativeEvent: boolean }) => onValueChange(nativeEvent)}
    />
  );
}
export function Switch(props: SwitchProps) {
  return <Toggle {...props} kind="switch" />;
}
export function Checkbox(props: CheckboxProps) {
  return <Toggle {...props} kind="checkbox" />;
}
export function ScrollView(props: ScrollViewProps) {
  useLifecycle(props);
  if (props.hidden) return null;
  const { direction, children, style, showsIndicators = true, testID } = props;
  return (
    <RNScrollView
      testID={testID}
      horizontal={direction === 'horizontal'}
      style={style}
      showsHorizontalScrollIndicator={showsIndicators}
      showsVerticalScrollIndicator={showsIndicators}>
      {children}
    </RNScrollView>
  );
}
