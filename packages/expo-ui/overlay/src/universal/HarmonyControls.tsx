import { requireNativeView } from 'expo';
import { createContext, useContext, useEffect, useRef, type ComponentType } from 'react';
import {
  Pressable,
  processColor,
  requireNativeComponent,
  ScrollView as RNScrollView,
  StyleSheet,
  Text as RNText,
  useColorScheme,
  useWindowDimensions,
  View,
  type ColorSchemeName,
  type ColorValue,
  type ViewProps,
} from 'react-native';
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

export type HostThemeValue = {
  colorScheme?: ColorSchemeName;
  isDark: boolean;
  tint?: string;
  rawTint?: ColorValue;
};

export const HostThemeContext = createContext<HostThemeValue | null>(null);

const ButtonContentColorContext = createContext<ColorValue | undefined>(undefined);

export function useHarmonyHostTheme(): HostThemeValue | null {
  return useContext(HostThemeContext);
}

export function toArgbHex(color?: ColorValue): string | undefined {
  if (color == null) return undefined;
  const processed = processColor(color);
  return typeof processed === 'number'
    ? '#' + (processed >>> 0).toString(16).padStart(8, '0')
    : undefined;
}

type ExpoSurfaceProps = ViewProps & {
  expoName: string;
  expoProps: Record<string, unknown>;
  expoViewId: string;
};

let slotCounter = 0;

function getExpoSurface(): ComponentType<ExpoSurfaceProps> {
  const g = globalThis as { __expoSurfaceComp?: ComponentType<ExpoSurfaceProps> };
  if (!g.__expoSurfaceComp) {
    g.__expoSurfaceComp = requireNativeComponent<ExpoSurfaceProps>('ExpoSurface');
  }
  return g.__expoSurfaceComp;
}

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
  matchContents = false,
  colorScheme,
  seedColor,
  ignoreSafeArea: _ignoreSafeArea,
  useViewportSizeMeasurement = false,
  ...rest
}: UniversalHostProps) {
  const systemScheme = useColorScheme();
  const effectiveScheme =
    colorScheme && (colorScheme as string) !== 'unspecified' ? colorScheme : systemScheme;
  const isDark = effectiveScheme === 'dark';
  const tint = toArgbHex(seedColor);
  const matchHorizontal =
    typeof matchContents === 'object' ? Boolean(matchContents.horizontal) : Boolean(matchContents);
  const windowDims = useWindowDimensions?.() ?? { width: 400, height: 800 };

  return (
    <HostThemeContext.Provider
      value={{
        colorScheme: effectiveScheme,
        isDark,
        tint,
        rawTint: seedColor,
      }}>
      <View
        {...rest}
        testID={testID}
        style={[
          layoutDirection
            ? { direction: layoutDirection === 'rightToLeft' ? 'rtl' : 'ltr' }
            : undefined,
          matchHorizontal ? { alignSelf: 'flex-start' } : undefined,
          useViewportSizeMeasurement ? { width: windowDims.width } : undefined,
          style,
        ]}
        onLayout={(e) => {
          onLayout?.(e);
          onLayoutContent?.({
            nativeEvent: {
              width: e.nativeEvent.layout.width,
              height: e.nativeEvent.layout.height,
            },
          });
        }}>
        {children}
      </View>
    </HostThemeContext.Provider>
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
    props.disabled ? { opacity: 0.5 } : undefined,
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
    <View
      testID={props.testID}
      pointerEvents={props.disabled ? 'none' : undefined}
      style={style}>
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
  const hostTheme = useHarmonyHostTheme();
  const buttonColor = useContext(ButtonContentColorContext);
  if (props.hidden) return null;
  return (
    <RNText
      testID={props.testID}
      numberOfLines={props.numberOfLines}
      onPress={props.onPress}
      disabled={props.disabled}
      style={[
        buttonColor != null
          ? { color: buttonColor, fontWeight: '500' as const }
          : hostTheme?.colorScheme
            ? { color: hostTheme.isDark ? '#ffffff' : '#1d1d1f' }
            : undefined,
        props.style,
        props.textStyle,
      ]}>
      {props.children}
    </RNText>
  );
}
export function Button(props: ButtonProps) {
  useLifecycle(props);
  const hostTheme = useHarmonyHostTheme();
  const slotIdRef = useRef('');
  if (!slotIdRef.current) slotIdRef.current = 'expo_ui_btn_' + ++slotCounter;
  if (props.hidden) return null;
  const variant = props.variant ?? 'filled';
  const hasCustomChildren = props.children != null && typeof props.children !== 'string';
  const label = typeof props.children === 'string' ? props.children : props.label;
  if (hasCustomChildren) {
    const Surface = getExpoSurface();
    const contentColor =
      variant === 'filled'
        ? '#ffffff'
        : (hostTheme?.rawTint ?? (hostTheme?.isDark ? '#60a5fa' : '#007aff'));
    return (
      <View style={[{ width: 144, height: 44 }, props.style]}>
        <Surface
          nativeID={slotIdRef.current}
          expoName="ExpoUI_Control"
          expoViewId=""
          expoProps={{ kind: 'slot' }}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}>
          <ButtonContentColorContext.Provider value={contentColor}>
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 12,
              }}>
              {props.children}
            </View>
          </ButtonContentColorContext.Provider>
        </Surface>
        <Control
          kind="button"
          variant={variant}
          slotId={slotIdRef.current}
          testID={props.testID}
          tint={hostTheme?.tint}
          appearance={hostTheme?.colorScheme ?? undefined}
          disabled={props.disabled}
          style={{ width: '100%', height: '100%' }}
          onPress={props.onPress}
        />
      </View>
    );
  }
  return (
    <Control
      kind="button"
      variant={variant}
      testID={props.testID}
      label={label}
      tint={hostTheme?.tint}
      appearance={hostTheme?.colorScheme ?? undefined}
      disabled={props.disabled}
      style={[{ width: 144, height: 44 }, props.style]}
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
  const hostTheme = useHarmonyHostTheme();
  const safeMax = max > min ? max : min + 1;
  return (
    <Control
      kind="slider"
      value={value}
      min={min}
      max={safeMax}
      step={step !== undefined && step > 0 ? step : Math.max(safeMax - min, 1) / 1000}
      tint={hostTheme?.tint}
      appearance={hostTheme?.colorScheme ?? undefined}
      testID={testID}
      style={{ width: '100%', height: 44 }}
      disabled={disabled}
      onValueChange={({ nativeEvent }: { nativeEvent: number }) => {
        if (!disabled) onValueChange(nativeEvent);
      }}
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
  const hostTheme = useHarmonyHostTheme();
  const labelTint = hostTheme?.colorScheme
    ? hostTheme.isDark
      ? '#ffffff'
      : '#1d1d1f'
    : undefined;
  return (
    <Control
      kind={kind}
      label={label}
      disabled={disabled}
      tint={hostTheme?.tint}
      trackTint={labelTint}
      appearance={hostTheme?.colorScheme ?? undefined}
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
  const { direction, children, style, showsIndicators = true, disabled, testID } = props;
  return (
    <RNScrollView
      testID={testID}
      horizontal={direction === 'horizontal'}
      scrollEnabled={!disabled}
      style={[disabled ? { opacity: 0.5 } : undefined, style]}
      showsHorizontalScrollIndicator={showsIndicators}
      showsVerticalScrollIndicator={showsIndicators}>
      {children}
    </RNScrollView>
  );
}
