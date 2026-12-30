import { createContext, isValidElement, useContext, type ReactNode } from 'react';
import {
  I18nManager,
  processColor,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  type ColorSchemeName,
  type ColorValue,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import {
  Button as ArkButton,
  Checkbox as ArkCheckbox,
  Column as ArkColumn,
  Host as ArkHost,
  Row as ArkRow,
  Scroll as ArkScroll,
  Slider as ArkSlider,
  Text as ArkText,
  Toggle as ArkToggle,
} from '../ark-ui';
import * as ArkModifiers from '../ark-ui/modifiers';
import type { ArkModifier } from '../ark-ui/modifiers/types';
import {
  ArkThemeScope,
  defineArkComposite,
  type ArkExpandContext,
} from '../ark-ui/runtime';
import type { ButtonProps } from './Button/types';
import type { CheckboxProps } from './Checkbox/types';
import type { ColumnProps } from './Column/types';
import type { UniversalHostProps } from './Host/types';
import type { RowProps } from './Row/types';
import type { ScrollViewProps } from './ScrollView/types';
import type { SliderProps } from './Slider/types';
import type { SwitchProps } from './Switch/types';
import type { TextProps } from './Text/types';
import type { UniversalAlignment, UniversalBaseProps, UniversalStyle } from './types';

export type HostThemeValue = {
  colorScheme?: ColorSchemeName;
  isDark: boolean;
  tint?: string;
  rawTint?: ColorValue;
  contentColor?: ColorValue;
  contentFontWeight?: 'lighter' | 'normal' | 'regular' | 'medium' | 'bold' | 'bolder' | number;
};

export const HostThemeContext = createContext<HostThemeValue | null>(null);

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

export function readArkTheme(ctx: ArkExpandContext): HostThemeValue {
  const raw = (ctx.theme ?? {}) as Partial<HostThemeValue>;
  return {
    colorScheme: raw.colorScheme ?? (ctx.isDark ? 'dark' : 'light'),
    isDark: raw.isDark ?? ctx.isDark,
    tint: raw.tint,
    rawTint: raw.rawTint,
    contentColor: raw.contentColor,
    contentFontWeight: raw.contentFontWeight,
  };
}

function isArkModifier(mod: unknown): mod is ArkModifier {
  return Boolean(
    mod && typeof mod === 'object' && (mod as { __arkModifier?: boolean }).__arkModifier === true
  );
}

function hasRenderableElement(node: ReactNode): boolean {
  if (node == null || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') {
    return false;
  }
  if (Array.isArray(node)) {
    return node.some(hasRenderableElement);
  }
  return isValidElement(node);
}

function flattenPureText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenPureText).join('');
  return '';
}

function roundToStep(value: number, step: number): number {
  const decimals = String(step).includes('.') ? String(step).split('.')[1]!.length : 0;
  return decimals > 0 ? Number(value.toFixed(Math.min(decimals, 8))) : Math.round(value);
}

export function transformUniversalModifiers(
  style: UniversalStyle | StyleProp<UniversalStyle> | undefined,
  props: Partial<
    Pick<
      UniversalBaseProps,
      'onPress' | 'onAppear' | 'onDisappear' | 'disabled' | 'hidden' | 'testID'
    >
  >,
  extraModifiers?: unknown[],
  options?: { skipOnPress?: boolean }
): ArkModifier[] {
  const mods: ArkModifier[] = [];
  const flat = (style ? StyleSheet.flatten(style as StyleProp<UniversalStyle>) : undefined) as
    | UniversalStyle
    | undefined;

  if (flat) {
    if (flat.width != null && flat.height != null) {
      mods.push(
        ArkModifiers.size({
          width: flat.width as number | string,
          height: flat.height as number | string,
        })
      );
    } else if (flat.width != null) {
      mods.push(ArkModifiers.width(flat.width as number | string));
    } else if (flat.height != null) {
      mods.push(ArkModifiers.height(flat.height as number | string));
    }

    const all = typeof flat.padding === 'number' ? flat.padding : undefined;
    const top =
      typeof flat.paddingTop === 'number'
        ? flat.paddingTop
        : typeof flat.paddingVertical === 'number'
          ? flat.paddingVertical
          : all;
    const bottom =
      typeof flat.paddingBottom === 'number'
        ? flat.paddingBottom
        : typeof flat.paddingVertical === 'number'
          ? flat.paddingVertical
          : all;
    const left =
      typeof flat.paddingLeft === 'number'
        ? flat.paddingLeft
        : typeof flat.paddingHorizontal === 'number'
          ? flat.paddingHorizontal
          : all;
    const right =
      typeof flat.paddingRight === 'number'
        ? flat.paddingRight
        : typeof flat.paddingHorizontal === 'number'
          ? flat.paddingHorizontal
          : all;
    if (top != null || bottom != null || left != null || right != null) {
      mods.push(
        ArkModifiers.padding({
          top: top ?? 0,
          right: right ?? 0,
          bottom: bottom ?? 0,
          left: left ?? 0,
        })
      );
    }

    if (flat.backgroundColor != null) {
      mods.push(ArkModifiers.backgroundColor(flat.backgroundColor));
    }
    if (typeof flat.borderRadius === 'number') {
      mods.push(ArkModifiers.borderRadius(flat.borderRadius));
      mods.push(ArkModifiers.clip(true));
    }
    if (typeof flat.borderWidth === 'number' && flat.borderWidth > 0 && flat.borderColor != null) {
      mods.push(
        ArkModifiers.border({
          width: flat.borderWidth,
          color: flat.borderColor,
          radius: typeof flat.borderRadius === 'number' ? flat.borderRadius : undefined,
        })
      );
    }
    if (typeof flat.opacity === 'number') {
      mods.push(ArkModifiers.opacity(flat.opacity));
    }
  }

  if (props.disabled) {
    mods.push(ArkModifiers.enabled(false));
    if (flat?.opacity == null) {
      mods.push(ArkModifiers.opacity(0.5));
    }
  }
  if (props.hidden) {
    mods.push(ArkModifiers.visibility('none'));
  }
  if (props.testID) {
    mods.push(ArkModifiers.id(props.testID));
  }
  if (props.onPress && !options?.skipOnPress && !props.disabled) {
    mods.push(ArkModifiers.onClick(props.onPress));
  }
  if (props.onAppear) {
    mods.push(ArkModifiers.onAppear(props.onAppear));
  }
  if (props.onDisappear) {
    mods.push(ArkModifiers.onDisappear(props.onDisappear));
  }

  if (Array.isArray(extraModifiers)) {
    for (const m of extraModifiers) {
      if (isArkModifier(m)) {
        mods.push(m);
      }
    }
  }

  return mods;
}

export function mapUniversalTextStyle(textStyle?: StyleProp<TextStyle>): {
  fontSize?: number;
  fontColor?: ColorValue;
  fontWeight?: 'lighter' | 'normal' | 'regular' | 'medium' | 'bold' | 'bolder' | number;
  fontStyle?: 'normal' | 'italic';
  fontFamily?: string;
  textAlign?: 'start' | 'center' | 'end' | 'justify';
  lineHeight?: number;
  letterSpacing?: number;
} {
  const flat = textStyle ? StyleSheet.flatten(textStyle) : undefined;
  if (!flat) return {};
  const out: {
    fontSize?: number;
    fontColor?: ColorValue;
    fontWeight?: 'lighter' | 'normal' | 'regular' | 'medium' | 'bold' | 'bolder' | number;
    fontStyle?: 'normal' | 'italic';
    fontFamily?: string;
    textAlign?: 'start' | 'center' | 'end' | 'justify';
    lineHeight?: number;
    letterSpacing?: number;
  } = {};
  if (typeof flat.fontSize === 'number') out.fontSize = flat.fontSize;
  if (flat.color != null) out.fontColor = flat.color;
  if (flat.fontWeight != null) {
    const fw = String(flat.fontWeight);
    const num = Number(fw);
    if (!Number.isNaN(num) && num > 0) {
      out.fontWeight = num;
    } else if (fw === 'bold' || fw === 'normal') {
      out.fontWeight = fw;
    }
  }
  if (flat.fontStyle === 'italic' || flat.fontStyle === 'normal') {
    out.fontStyle = flat.fontStyle;
  }
  if (typeof flat.fontFamily === 'string' && flat.fontFamily.length > 0) {
    out.fontFamily = flat.fontFamily;
  }
  if (flat.textAlign === 'center') out.textAlign = 'center';
  else if (flat.textAlign === 'right') out.textAlign = 'end';
  else if (flat.textAlign === 'left') out.textAlign = 'start';
  else if (flat.textAlign === 'justify') out.textAlign = 'justify';
  if (typeof flat.lineHeight === 'number') out.lineHeight = flat.lineHeight;
  if (typeof flat.letterSpacing === 'number') out.letterSpacing = flat.letterSpacing;
  return out;
}

function mapRowAlign(value?: UniversalAlignment): 'top' | 'center' | 'bottom' {
  if (value === 'center') return 'center';
  if (value === 'end') return 'bottom';
  return 'top';
}

export function Host({
  children,
  style,
  onLayoutContent,
  layoutDirection,
  testID,
  matchContents = false,
  colorScheme,
  seedColor,
  useViewportSizeMeasurement = false,
  accessible,
  accessibilityLabel,
  pointerEvents,
  onLayout,
}: UniversalHostProps) {
  const systemScheme = useColorScheme();
  const effectiveScheme: 'light' | 'dark' =
    colorScheme && (colorScheme as string) !== 'unspecified'
      ? (colorScheme as 'light' | 'dark')
      : systemScheme === 'dark'
        ? 'dark'
        : 'light';
  const effectiveDir: 'ltr' | 'rtl' =
    layoutDirection === 'rightToLeft'
      ? 'rtl'
      : layoutDirection === 'leftToRight'
        ? 'ltr'
        : I18nManager?.isRTL
          ? 'rtl'
          : 'ltr';
  const isDark = effectiveScheme === 'dark';
  const tint = toArgbHex(seedColor);
  const windowDims = useWindowDimensions?.() ?? { width: 400, height: 800 };
  const flatStyle = style ? StyleSheet.flatten(style) : undefined;

  const theme: HostThemeValue = {
    colorScheme: effectiveScheme,
    isDark,
    tint,
    rawTint: seedColor,
  };

  return (
    <HostThemeContext.Provider value={theme}>
      <ArkHost
        colorScheme={effectiveScheme}
        layoutDirection={effectiveDir}
        matchContents={matchContents}
        testID={testID}
        accessible={accessible}
        accessibilityLabel={accessibilityLabel}
        pointerEvents={pointerEvents}
        onLayout={onLayout}
        hostTheme={theme}
        style={[
          useViewportSizeMeasurement
            ? {
                width: windowDims.width,
                ...(flatStyle?.height == null && !matchContents ? { flex: 1 } : {}),
              }
            : undefined,
          style,
        ]}
        onLayoutContent={
          onLayoutContent
            ? (e) => onLayoutContent({ nativeEvent: { width: e.width, height: e.height } })
            : undefined
        }>
        {children}
      </ArkHost>
    </HostThemeContext.Provider>
  );
}

export const Column = defineArkComposite<ColumnProps>('Universal.Column', (props, ctx) => {
  if (props.hidden) return null;
  const flat = props.style ? (StyleSheet.flatten(props.style) as UniversalStyle) : undefined;
  const mods = transformUniversalModifiers(props.style, props, props.modifiers);
  const defaultWidth =
    ctx.matchHorizontal || flat?.width != null ? [] : [ArkModifiers.width('100%')];
  return (
    <ArkColumn
      space={props.spacing ?? 0}
      alignItems={props.alignment ?? 'start'}
      modifiers={[...defaultWidth, ...mods]}>
      {props.children}
    </ArkColumn>
  );
});

export const Row = defineArkComposite<RowProps>('Universal.Row', (props) => {
  if (props.hidden) return null;
  const mods = transformUniversalModifiers(props.style, props, props.modifiers);
  return (
    <ArkRow space={props.spacing ?? 0} alignItems={mapRowAlign(props.alignment)} modifiers={mods}>
      {props.children}
    </ArkRow>
  );
});

export const Text = defineArkComposite<TextProps>('Universal.Text', (props, ctx) => {
  if (props.hidden) return null;
  const theme = readArkTheme(ctx);
  const mapped = mapUniversalTextStyle(props.textStyle);
  const defaultColor = theme.contentColor ?? (theme.isDark ? '#ffffff' : '#1d1d1f');
  const mods = transformUniversalModifiers(props.style, props, props.modifiers);
  return (
    <ArkText
      fontSize={mapped.fontSize ?? 14}
      fontColor={mapped.fontColor ?? defaultColor}
      fontWeight={mapped.fontWeight ?? theme.contentFontWeight ?? 'normal'}
      fontStyle={mapped.fontStyle}
      fontFamily={mapped.fontFamily}
      textAlign={mapped.textAlign}
      maxLines={props.numberOfLines}
      textOverflow={props.numberOfLines != null ? 'ellipsis' : undefined}
      lineHeight={mapped.lineHeight}
      letterSpacing={mapped.letterSpacing}
      modifiers={mods}>
      {props.children}
    </ArkText>
  );
});

export const Button = defineArkComposite<ButtonProps>('Universal.Button', (props, ctx) => {
  if (props.hidden) return null;
  const theme = readArkTheme(ctx);
  const variant = props.variant ?? 'filled';
  const accent = theme.rawTint ?? '#0a59f7';
  const flatStyle = props.style ? (StyleSheet.flatten(props.style) as UniversalStyle) : undefined;
  const hasCustomChildren = hasRenderableElement(props.children);
  const textChildren = flattenPureText(props.children);
  const label = textChildren.length > 0 ? textChildren : (props.label ?? '');

  const buttonStyle =
    variant === 'outlined' ? 'normal' : variant === 'text' ? 'textual' : 'emphasized';
  const contentColor: ColorValue = variant === 'filled' ? '#ffffff' : accent;
  const hasCustomRadius = typeof flatStyle?.borderRadius === 'number';
  const hasCustomHeight = flatStyle?.height != null;

  const variantMods: ArkModifier[] = [
    ...(!hasCustomChildren && !hasCustomHeight ? [ArkModifiers.height(40)] : []),
    ArkModifiers.padding({
      horizontal: 16,
      vertical: hasCustomChildren ? 8 : 0,
    }),
  ];
  if (variant === 'filled' && theme.rawTint != null) {
    variantMods.push(ArkModifiers.backgroundColor(accent));
  } else if (variant === 'outlined') {
    variantMods.push(ArkModifiers.backgroundColor('transparent'));
    variantMods.push(
      ArkModifiers.border({
        width: 1,
        color: accent,
        radius: hasCustomRadius ? flatStyle.borderRadius : 20,
      })
    );
  }

  const userMods = transformUniversalModifiers(props.style, props, props.modifiers, {
    skipOnPress: true,
  });

  if (hasCustomChildren) {
    return (
      <ArkButton
        type={hasCustomRadius ? 'normal' : 'capsule'}
        buttonStyle={buttonStyle}
        fontColor={contentColor}
        onClick={props.disabled ? undefined : props.onPress}
        modifiers={[...variantMods, ...userMods]}>
        <ArkThemeScope theme={{ contentColor, contentFontWeight: 'medium' }}>
          {props.children as ReactNode}
        </ArkThemeScope>
      </ArkButton>
    );
  }

  return (
    <ArkButton
      label={label}
      type={hasCustomRadius ? 'normal' : 'capsule'}
      buttonStyle={buttonStyle}
      fontColor={contentColor}
      onClick={props.disabled ? undefined : props.onPress}
      modifiers={[...variantMods, ...userMods]}
    />
  );
});

export const Slider = defineArkComposite<SliderProps>('Universal.Slider', (props, ctx) => {
  const anyProps = props as SliderProps & Partial<UniversalBaseProps>;
  if (anyProps.hidden) return null;
  const theme = readArkTheme(ctx);
  const min = props.min ?? 0;
  const max = props.max ?? 1;
  const span = max > min ? max - min : 1;
  const hasDiscreteStep =
    typeof props.step === 'number' && Number.isFinite(props.step) && props.step > 0;
  // Normalize to integer [0, scale] with step=1 so ArkUI SliderOptions.step never violates [0.01, max - min].
  const scale = hasDiscreteStep ? Math.max(1, Math.round(span / props.step!)) : 1000;
  const clampedValue = Math.max(min, Math.min(min + span, props.value));
  const normalizedValue = Math.round(((clampedValue - min) / span) * scale);

  const flat = anyProps.style ? (StyleSheet.flatten(anyProps.style) as UniversalStyle) : undefined;
  const mods = transformUniversalModifiers(anyProps.style, anyProps, props.modifiers, {
    skipOnPress: true,
  });
  const defaultWidth =
    ctx.matchHorizontal || flat?.width != null ? [] : [ArkModifiers.width('100%')];

  return (
    <ArkSlider
      value={normalizedValue}
      min={0}
      max={scale}
      step={1}
      selectedColor={theme.rawTint ?? '#0a59f7'}
      onChange={(nextNorm) => {
        if (props.disabled) return;
        const raw = min + (nextNorm / scale) * span;
        const nextVal = hasDiscreteStep
          ? roundToStep(min + Math.round((raw - min) / props.step!) * props.step!, props.step!)
          : raw;
        props.onValueChange(Math.max(min, Math.min(min + span, nextVal)));
      }}
      modifiers={[...defaultWidth, ...mods]}
    />
  );
});

export const Switch = defineArkComposite<SwitchProps>('Universal.Switch', (props, ctx) => {
  const anyProps = props as SwitchProps & Partial<UniversalBaseProps>;
  if (anyProps.hidden) return null;
  const theme = readArkTheme(ctx);
  const mods = transformUniversalModifiers(anyProps.style, anyProps, props.modifiers, {
    skipOnPress: true,
  });
  const toggleEl = (
    <ArkToggle
      type="switch"
      isOn={Boolean(props.value)}
      selectedColor={theme.rawTint ?? '#0a59f7'}
      onChange={(isOn) => {
        if (!props.disabled) {
          props.onValueChange(isOn);
        }
      }}
      modifiers={props.label ? (props.disabled ? [ArkModifiers.enabled(false)] : undefined) : mods}
    />
  );
  if (!props.label) {
    return toggleEl;
  }
  const defaultWidth = ctx.matchHorizontal ? [] : [ArkModifiers.width('100%')];
  return (
    <ArkRow space={10} alignItems="center" modifiers={[...defaultWidth, ...mods]}>
      <ArkText
        fontSize={15}
        fontColor={theme.isDark ? '#ffffff' : '#1d1d1f'}
        modifiers={[
          ArkModifiers.layoutWeight(1),
          ...(props.disabled
            ? []
            : [ArkModifiers.onClick(() => props.onValueChange(!props.value))]),
        ]}>
        {props.label}
      </ArkText>
      {toggleEl}
    </ArkRow>
  );
});

export const Checkbox = defineArkComposite<CheckboxProps>('Universal.Checkbox', (props, ctx) => {
  const anyProps = props as CheckboxProps & Partial<UniversalBaseProps>;
  if (anyProps.hidden) return null;
  const theme = readArkTheme(ctx);
  const mods = transformUniversalModifiers(anyProps.style, anyProps, props.modifiers, {
    skipOnPress: true,
  });
  const boxEl = (
    <ArkCheckbox
      select={Boolean(props.value)}
      selectedColor={theme.rawTint ?? '#0a59f7'}
      shape="roundedSquare"
      onChange={(selected) => {
        if (!props.disabled) {
          props.onValueChange(selected);
        }
      }}
      modifiers={props.label ? (props.disabled ? [ArkModifiers.enabled(false)] : undefined) : mods}
    />
  );
  if (!props.label) {
    return boxEl;
  }
  // Attach onClick ONLY on the label Text so tapping the native Checkbox never double-fires onValueChange.
  return (
    <ArkRow space={8} alignItems="center" modifiers={mods}>
      {boxEl}
      <ArkText
        fontSize={15}
        fontColor={theme.isDark ? '#ffffff' : '#1d1d1f'}
        modifiers={
          props.disabled
            ? undefined
            : [ArkModifiers.onClick(() => props.onValueChange(!props.value))]
        }>
        {props.label}
      </ArkText>
    </ArkRow>
  );
});

export const ScrollView = defineArkComposite<ScrollViewProps>(
  'Universal.ScrollView',
  (props, ctx) => {
    if (props.hidden) return null;
    const { direction, children, style, showsIndicators = true, disabled } = props;
    const flat = style ? (StyleSheet.flatten(style) as UniversalStyle) : undefined;
    const mods = transformUniversalModifiers(style, props, props.modifiers);
    const defaultWidth =
      ctx.matchHorizontal || flat?.width != null ? [] : [ArkModifiers.width('100%')];
    return (
      <ArkScroll
        scrollable={direction === 'horizontal' ? 'horizontal' : 'vertical'}
        scrollBar={showsIndicators ? 'auto' : 'off'}
        enableScrollInteraction={!disabled}
        modifiers={[...defaultWidth, ...mods]}>
        {children}
      </ArkScroll>
    );
  }
);
