import type { Ref } from 'react';
import type { KeyboardTypeOptions, ReturnKeyTypeOptions } from 'react-native';

import {
  TextArea as ArkTextArea,
  TextInput as ArkTextInput,
  type TextAreaRef,
  type TextInputRef as ArkTextInputRef,
} from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import {
  mapUniversalTextStyle,
  readArkTheme,
  transformUniversalModifiers,
} from '../HarmonyControls';
import type { UniversalBaseProps } from '../types';
import type { TextInputProps } from './types';
import {
  enterKeyHintToReturnKeyType,
  inputModeToKeyboardType,
  resolveEditable,
} from './utils';

function mapKeyboardType(
  value?: KeyboardTypeOptions
): 'normal' | 'email' | 'number' | 'phoneNumber' | 'numberDecimal' | 'url' {
  if (value === 'email-address') return 'email';
  if (value === 'phone-pad') return 'phoneNumber';
  if (value === 'number-pad') return 'number';
  if (value === 'numeric' || value === 'decimal-pad') return 'numberDecimal';
  if (value === 'url') return 'url';
  return 'normal';
}

function mapReturnKeyType(
  value?: ReturnKeyTypeOptions,
  multiline?: boolean
): 'go' | 'search' | 'send' | 'next' | 'done' | 'previous' | 'newLine' {
  if (value === 'go') return 'go';
  if (value === 'search' || value === 'google' || value === 'yahoo') return 'search';
  if (value === 'send') return 'send';
  if (value === 'next') return 'next';
  if (value === 'previous') return 'previous';
  if (multiline && (value === undefined || value === 'default')) return 'newLine';
  return 'done';
}

function mapTextAlign(value?: string): 'start' | 'center' | 'end' | 'justify' | undefined {
  if (value === 'center') return 'center';
  if (value === 'right') return 'end';
  if (value === 'left') return 'start';
  if (value === 'justify') return 'justify';
  return undefined;
}

export const TextInput = defineArkComposite<TextInputProps>(
  'Universal.TextInput',
  (props, ctx) => {
    const anyProps = props as TextInputProps & Partial<UniversalBaseProps>;
    if (anyProps.hidden) return null;
    const theme = readArkTheme(ctx);
    const isDark = theme.isDark;
    const editable = resolveEditable(props.editable, props.readOnly);
    const keyboardType = props.keyboardType ?? inputModeToKeyboardType(props.inputMode);
    const returnKeyType =
      props.returnKeyType ??
      (props.multiline && props.enterKeyHint === 'enter'
        ? undefined
        : enterKeyHintToReturnKeyType(props.enterKeyHint));
    const textValue = props.value
      ? props.value.value
      : ctx.getUncontrolledText(props.defaultValue ?? '');
    const mappedText = mapUniversalTextStyle(props.textStyle);

    const handleChange = (next: string) => {
      if (next === textValue) return;
      if (props.value) {
        props.value.value = next;
      } else {
        ctx.setUncontrolledText(next);
      }
      props.onChangeText?.(next);
    };

    const handleSelectionChange = (sel: { start: number; end: number }) => {
      if (props.selection) {
        props.selection.value = sel;
      }
      props.onSelectionChange?.(sel);
    };

    const lines = props.numberOfLines ?? props.rows;
    const defaultHeight = props.multiline
      ? Math.max(42, (typeof lines === 'number' && lines > 0 ? lines : 3) * 22 + 22)
      : 42;
    const defaultWidth = ctx.matchHorizontal ? [] : [ArkModifiers.width('100%')];
    const baseMods = [
      ...defaultWidth,
      ArkModifiers.height(defaultHeight),
      ArkModifiers.backgroundColor(isDark ? '#1f1f23' : '#ffffff'),
      ArkModifiers.borderRadius(8),
      ArkModifiers.border({
        width: 1,
        color: isDark ? '#3f3f46' : '#e4e4e7',
        radius: 8,
      }),
    ];
    const userMods = transformUniversalModifiers(props.style, anyProps, props.modifiers, {
      skipOnPress: true,
    });

    const placeholderColor = props.placeholderTextColor ?? (isDark ? '#a1a1aa' : '#6b7280');
    const fontColor = mappedText.fontColor ?? (isDark ? '#ffffff' : '#18181b');
    const fontSize = mappedText.fontSize ?? 14;
    const caretColor = props.caretHidden
      ? 'transparent'
      : (props.cursorColor ?? props.selectionColor ?? theme.rawTint);
    const resolvedAlign = mapTextAlign(props.textAlign) ?? mappedText.textAlign;

    if (props.multiline) {
      return (
        <ArkTextArea
          ref={props.ref as Ref<TextAreaRef>}
          text={textValue}
          placeholder={props.placeholder}
          enterKeyType={mapReturnKeyType(returnKeyType, true)}
          maxLength={props.maxLength}
          maxLines={lines}
          placeholderColor={placeholderColor}
          fontColor={fontColor}
          fontSize={fontSize}
          fontWeight={mappedText.fontWeight}
          fontFamily={mappedText.fontFamily}
          lineHeight={mappedText.lineHeight}
          letterSpacing={mappedText.letterSpacing}
          caretColor={caretColor}
          textAlign={resolvedAlign}
          defaultFocus={props.autoFocus}
          readOnly={editable === false}
          onChange={handleChange}
          onSubmit={props.onSubmitEditing ? (_key, val) => props.onSubmitEditing?.(val) : undefined}
          onFocus={props.onFocus}
          onBlur={props.onBlur}
          onContentSizeChange={props.onContentSizeChange}
          onSelectionChange={
            props.selection || props.onSelectionChange ? handleSelectionChange : undefined
          }
          modifiers={[...baseMods, ...userMods]}
        />
      );
    }

    return (
      <ArkTextInput
        ref={props.ref as Ref<ArkTextInputRef>}
        text={textValue}
        placeholder={props.placeholder}
        type={props.secureTextEntry ? 'password' : mapKeyboardType(keyboardType)}
        enterKeyType={mapReturnKeyType(returnKeyType, false)}
        maxLength={props.maxLength}
        placeholderColor={placeholderColor}
        fontColor={fontColor}
        fontSize={fontSize}
        fontWeight={mappedText.fontWeight}
        fontFamily={mappedText.fontFamily}
        lineHeight={mappedText.lineHeight}
        letterSpacing={mappedText.letterSpacing}
        caretColor={caretColor}
        cancelButton="never"
        showPasswordIcon={props.secureTextEntry === true}
        textAlign={resolvedAlign}
        selectAllOnFocus={props.selectTextOnFocus}
        defaultFocus={props.autoFocus}
        readOnly={editable === false}
        onChange={handleChange}
        onSubmit={props.onSubmitEditing ? (_key, val) => props.onSubmitEditing?.(val) : undefined}
        onFocus={props.onFocus}
        onBlur={props.onBlur}
        onContentSizeChange={props.onContentSizeChange}
        onSelectionChange={
          props.selection || props.onSelectionChange ? handleSelectionChange : undefined
        }
        modifiers={[...baseMods, ...userMods]}
      />
    );
  }
);

export * from './types';
export { type ObservableState } from '../State';
