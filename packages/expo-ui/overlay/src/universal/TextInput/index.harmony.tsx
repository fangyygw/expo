import { useImperativeHandle, useRef, useState } from 'react';
import { TextInput as RNTextInput, StyleSheet, useColorScheme } from 'react-native';

import { useHarmonyHostTheme } from '../HarmonyControls';
import { useNativeState } from '../State';
import type { TextInputProps } from './types';
import { colors } from '../webUtils';

const styles = StyleSheet.create({
  input: {
    backgroundColor: colors.background,
    borderColor: colors.gray[200],
    borderRadius: 8,
    borderStyle: 'solid',
    borderWidth: 1,
    color: colors.gray[900],
    fontSize: 14,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  darkInput: {
    backgroundColor: '#1f1f23',
    borderColor: '#3f3f46',
    color: '#ffffff',
  },
  focused: {
    borderColor: colors.primary[500],
  },
  multiline: {
    minHeight: 80,
    paddingVertical: 11,
    textAlignVertical: 'top',
  },
});

export function TextInput({
  ref,
  value,
  onChangeText,
  placeholder,
  autoFocus,
  editable,
  multiline,
  keyboardType,
  autoCapitalize,
  autoCorrect,
  returnKeyType,
  onSubmitEditing,
  onFocus,
  onBlur,
  cursorColor,
  textAlign,
  readOnly,
  inputMode,
  enterKeyHint,
  defaultValue,
  numberOfLines,
  rows,
  testID,
  placeholderTextColor,
  style,
  textStyle,
  secureTextEntry,
  autoComplete,
  onContentSizeChange,
  maxLength,
  caretHidden,
  selectionColor,
  selection,
  onSelectionChange,
  selectTextOnFocus,
}: TextInputProps) {
  const systemScheme = useColorScheme();
  const hostTheme = useHarmonyHostTheme();
  const isDark = hostTheme ? hostTheme.isDark : systemScheme === 'dark';
  const [focused, setFocused] = useState(false);
  const [fallbackSelection, setFallbackSelection] = useState<
    { start: number; end: number } | undefined
  >(undefined);
  const initialFallbackRef = useRef(defaultValue ?? '');
  const fallback = useNativeState<string>(initialFallbackRef.current);
  const state = value ?? fallback;

  const innerRef = useRef<RNTextInput>(null);
  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        innerRef.current?.focus();
        return Promise.resolve();
      },
      blur: () => {
        innerRef.current?.blur();
        return Promise.resolve();
      },
      clear: () => {
        innerRef.current?.clear();
        state.value = '';
        setFallbackSelection(undefined);
      },
      isFocused: () => innerRef.current?.isFocused() ?? false,
      setSelection: (start: number, end: number) => {
        if (selection) {
          selection.value = { start, end };
        } else {
          setFallbackSelection({ start, end });
        }
        (
          innerRef.current as unknown as {
            setSelection?: (s: number, e: number) => void;
          } | null
        )?.setSelection?.(start, end);
        return Promise.resolve();
      },
    }),
    [state, selection]
  );

  const selectionHandler =
    onSelectionChange || selection || fallbackSelection !== undefined
      ? (e: { nativeEvent: { selection: { start: number; end: number } } }) => {
          const next = e.nativeEvent.selection;
          if (selection) {
            selection.value = next;
          } else if (fallbackSelection !== undefined) {
            setFallbackSelection(undefined);
          }
          onSelectionChange?.(next);
        }
      : undefined;

  const resolvedEditable =
    editable !== undefined ? editable : readOnly !== undefined ? !readOnly : undefined;

  return (
    <RNTextInput
      ref={innerRef}
      value={state.value}
      placeholder={placeholder}
      placeholderTextColor={placeholderTextColor ?? (isDark ? '#a1a1aa' : colors.gray[500])}
      autoFocus={autoFocus}
      editable={resolvedEditable}
      readOnly={editable !== undefined ? undefined : readOnly}
      multiline={multiline}
      numberOfLines={numberOfLines ?? rows}
      secureTextEntry={secureTextEntry}
      autoComplete={autoComplete}
      maxLength={maxLength}
      caretHidden={caretHidden}
      selectionColor={selectionColor}
      testID={testID}
      keyboardType={keyboardType}
      inputMode={keyboardType !== undefined ? undefined : inputMode}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      returnKeyType={returnKeyType}
      enterKeyHint={returnKeyType !== undefined ? undefined : enterKeyHint}
      cursorColor={cursorColor}
      onSubmitEditing={onSubmitEditing ? (e) => onSubmitEditing(e.nativeEvent.text) : undefined}
      onFocus={() => {
        setFocused(true);
        onFocus?.();
      }}
      onBlur={() => {
        setFocused(false);
        onBlur?.();
      }}
      onChangeText={(text) => {
        state.value = text;
        if (!selection && fallbackSelection !== undefined) {
          setFallbackSelection(undefined);
        }
        onChangeText?.(text);
      }}
      onContentSizeChange={
        onContentSizeChange ? (e) => onContentSizeChange(e.nativeEvent.contentSize) : undefined
      }
      selectTextOnFocus={selectTextOnFocus}
      selection={selection ? selection.value : fallbackSelection}
      onSelectionChange={selectionHandler}
      style={[
        styles.input,
        isDark && styles.darkInput,
        focused && styles.focused,
        multiline && styles.multiline,
        style,
        textStyle,
        textAlign && textAlign !== 'auto' ? { textAlign } : null,
      ]}
    />
  );
}

export * from './types';
export { type ObservableState } from '../State';
