import { useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Image, Pressable, Text, useColorScheme } from 'react-native';

import { ChoiceList } from '../ChoiceList.harmony';
import type { MenuAction, MenuComponentProps, MenuComponentRef } from './types';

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
  const dark = (colorScheme ?? system) === 'dark';
  const color = dark ? 'white' : '#171717';
  const opened = useRef(false);
  const [stack, setStack] = useState<MenuAction[] | null>(null);
  function show() {
    if (opened.current) return;
    opened.current = true;
    setStack([]);
    onOpenMenu?.();
  }
  function close() {
    if (!opened.current) return;
    opened.current = false;
    setStack(null);
    onCloseMenu?.();
  }
  useImperativeHandle(ref, () => ({ show }));
  const current = stack?.[stack.length - 1];
  const row = { paddingHorizontal: 20, paddingVertical: 14 };
  function renderActions(list: MenuAction[], prefix = ''): React.ReactNode {
    return list.map((action, index) => {
      if (action.attributes?.hidden) return null;
      const key = prefix + index;
      const disabled = action.attributes?.disabled;
      const nested = !!action.subactions?.length;
      if (nested && action.displayInline && !disabled)
        return renderActions(action.subactions!, key + '-');
      return (
        <Pressable
          key={key}
          disabled={disabled}
          accessibilityRole="menuitem"
          accessibilityState={{ disabled, selected: action.state === 'on' }}
          style={[
            row,
            { flexDirection: 'row', gap: 12, alignItems: 'center', opacity: disabled ? 0.4 : 1 },
          ]}
          onPress={() => {
            if (disabled) return;
            if (nested) setStack([...(stack ?? []), action]);
            else {
              onPressAction?.({ nativeEvent: { event: action.id ?? action.title } });
              close();
            }
          }}>
          {action.image && typeof action.image !== 'string' && (
            <Image
              source={action.image}
              style={{ width: 22, height: 22, tintColor: action.imageColor }}
            />
          )}
          <Text
            style={{
              flex: 1,
              fontSize: 16,
              color: action.titleColor ?? (action.attributes?.destructive ? '#d32f2f' : color),
            }}>
            {action.title}
          </Text>
          <Text style={{ color }}>{nested ? '›' : action.state === 'on' ? '✓' : ''}</Text>
        </Pressable>
      );
    });
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        testID={testID}
        style={style}
        onPress={shouldOpenOnLongPress ? undefined : show}
        onLongPress={shouldOpenOnLongPress ? show : undefined}>
        {children}
      </Pressable>
      {stack && (
        <ChoiceList title={current?.title ?? title} dark={dark} onClose={close}>
          {current && (
            <Pressable
              accessibilityRole="button"
              style={row}
              onPress={() => setStack(stack.slice(0, -1))}>
              <Text style={{ color }}>‹ {stack[stack.length - 2]?.title ?? title ?? 'Back'}</Text>
            </Pressable>
          )}
          {renderActions(current?.subactions ?? actions)}
        </ChoiceList>
      )}
    </>
  );
}
