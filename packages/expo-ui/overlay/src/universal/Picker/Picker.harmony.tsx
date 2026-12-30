import { Select as ArkSelect, TextPicker as ArkTextPicker } from '../../ark-ui';
import * as ArkModifiers from '../../ark-ui/modifiers';
import { defineArkComposite } from '../../ark-ui/runtime';
import { readArkTheme, transformUniversalModifiers } from '../HarmonyControls';
import type { UniversalBaseProps } from '../types';
import { extractPickerItems } from './PickerItem';
import type { PickerItemValue, PickerProps } from './types';

function PickerComponent<T extends PickerItemValue>(props: PickerProps<T>) {
  return PickerImpl(props as unknown as PickerProps<PickerItemValue>);
}

const PickerImpl = defineArkComposite<PickerProps<PickerItemValue>>(
  'Universal.Picker',
  (props, ctx) => {
    const anyProps = props as PickerProps<PickerItemValue> & Partial<UniversalBaseProps>;
    if (anyProps.hidden) return null;
    const theme = readArkTheme(ctx);
    const enabled = props.enabled !== false;
    const items = extractPickerItems<PickerItemValue>(props.children);
    const labels = items.map((item) => item.label);
    const rawIdx = items.findIndex((item) => item.value === props.selectedValue);
    const selectedIdx = rawIdx >= 0 ? rawIdx : 0;
    const isDisabled = !enabled || items.length === 0;
    const mods = transformUniversalModifiers(
      anyProps.style,
      { ...anyProps, disabled: isDisabled },
      props.modifiers,
      { skipOnPress: true }
    );
    const defaultWidth = ctx.matchHorizontal ? [] : [ArkModifiers.width('100%')];

    if (props.appearance === 'wheel') {
      if (labels.length === 0) return null;
      return (
        <ArkTextPicker
          range={labels}
          selected={selectedIdx}
          canLoop={false}
          defaultPickerItemHeight={38}
          onChange={(_val, idx) => {
            const index = Array.isArray(idx) ? idx[0] : idx;
            if (enabled && typeof index === 'number' && items[index]) {
              props.onValueChange(items[index]!.value);
            }
          }}
          modifiers={[...defaultWidth, ArkModifiers.height(156), ...mods]}
        />
      );
    }

    const displayValue =
      rawIdx >= 0
        ? (items[rawIdx]?.label ?? '')
        : props.selectedValue === undefined
          ? (items[0]?.label ?? '')
          : '';

    return (
      <ArkSelect
        options={labels}
        selected={selectedIdx}
        value={displayValue}
        fontColor={theme.isDark ? '#ffffff' : '#1d1d1f'}
        selectedOptionFontColor={theme.rawTint ?? '#0a59f7'}
        onSelect={(index) => {
          if (enabled && items[index]) {
            props.onValueChange(items[index]!.value);
          }
        }}
        modifiers={[...defaultWidth, ArkModifiers.height(44), ...mods]}
      />
    );
  }
);

(PickerComponent as unknown as { $$arkExpand: unknown }).$$arkExpand = PickerImpl.$$arkExpand;
PickerComponent.displayName = 'Universal.Picker';

export { PickerComponent as Picker };
