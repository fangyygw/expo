import { requireNativeView } from 'expo';
import { useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import {
  Image,
  Pressable,
  processColor,
  StyleSheet,
  useColorScheme,
  type ColorValue,
  type ImageSourcePropType,
} from 'react-native';

import type { MenuAction, MenuComponentProps, MenuComponentRef } from './types';

const Control = requireNativeView<Record<string, unknown>>('ExpoUI', 'Control');

function toArgbHex(color?: ColorValue): string | undefined {
  if (color == null) return undefined;
  const processed = processColor(color);
  return typeof processed === 'number'
    ? '#' + (processed >>> 0).toString(16).padStart(8, '0')
    : undefined;
}

type SerializedMenuNode = {
  id: string;
  title: string;
  titleColor?: string;
  glyph?: string;
  imageColor?: string;
  checked?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  displayInline?: boolean;
  subactions?: SerializedMenuNode[];
};

function serializeImage(image: unknown): string | undefined {
  if (typeof image === 'string' && image.length > 0) {
    if (/^(https?:|file:|data:|\/)/.test(image)) return image;
    return image.replace(/\./g, '_');
  }
  if (typeof image === 'number' || (image && typeof image === 'object')) {
    const resolved = Image.resolveAssetSource(image as ImageSourcePropType);
    if (resolved?.uri) return resolved.uri;
  }
  return undefined;
}

function serializeActions(list: MenuAction[]): SerializedMenuNode[] {
  const result: SerializedMenuNode[] = [];
  for (const action of list) {
    if (action.attributes?.hidden) continue;
    const node: SerializedMenuNode = {
      id: action.id ?? action.title,
      title: action.title,
      titleColor: toArgbHex(action.titleColor),
      glyph: serializeImage(action.image),
      imageColor: toArgbHex(action.imageColor),
      checked: action.state === 'on',
      destructive: action.attributes?.destructive === true,
      disabled: action.attributes?.disabled === true,
      displayInline: action.displayInline === true,
    };
    if (action.subactions?.length) {
      node.subactions = serializeActions(action.subactions);
    }
    result.push(node);
  }
  return result;
}

export function MenuView({
  ref,
  children,
  actions,
  title,
  colorScheme,
  testID,
  style,
  onOpenMenu,
  onCloseMenu,
  onPressAction,
  shouldOpenOnLongPress,
}: MenuComponentProps & { ref?: Ref<MenuComponentRef> }) {
  const system = useColorScheme();
  const effectiveScheme = colorScheme ?? system ?? undefined;
  const opened = useRef(false);
  const [openGen, setOpenGen] = useState(0);
  const menuJson = useMemo(() => JSON.stringify(serializeActions(actions)), [actions]);
  function show() {
    setOpenGen((gen) => gen + 1);
  }
  useImperativeHandle(ref, () => ({ show }), []);
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      style={style}
      onPress={shouldOpenOnLongPress ? undefined : show}
      onLongPress={shouldOpenOnLongPress ? show : undefined}>
      <Control
        kind="menu"
        label={title ?? ''}
        menuJson={menuJson}
        openGeneration={openGen}
        appearance={effectiveScheme}
        style={StyleSheet.absoluteFill}
        onOpen={() => {
          if (!opened.current) {
            opened.current = true;
            onOpenMenu?.();
          }
        }}
        onClose={() => {
          if (opened.current) {
            opened.current = false;
            onCloseMenu?.();
          }
        }}
        onPress={({ nativeEvent }: { nativeEvent: string }) => {
          onPressAction?.({ nativeEvent: { event: nativeEvent } });
        }}
      />
      {children}
    </Pressable>
  );
}
