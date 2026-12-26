'use client';

import React, {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BackHandler,
  I18nManager,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { SplitViewColumnProps } from './elements';
import type { SplitViewProps } from './split-view';
import { usePathname } from '../hooks/usePathname';
import { IsWithinLayoutContext } from '../layouts/IsWithinLayoutContext';
import {
  NavigationRouteContext,
  PreventRemoveContext,
  useNavigation,
  usePreventRemove,
  useIsFocused,
} from '../react-navigation/native';
import { Slot } from '../views/Navigator';

export type { SplitViewColumnProps, SplitViewProps };
export type { SplitHostProps } from 'react-native-screens/experimental';

const WithinSplitView = createContext(false);
type Column = NonNullable<SplitViewProps['topColumnForCollapsing']>;
type Mode = NonNullable<SplitViewProps['preferredDisplayMode']>;

export function SplitViewColumn({ children }: SplitViewColumnProps) {
  return <SafeAreaProvider>{children}</SafeAreaProvider>;
}
export function SplitViewInspector({ children }: SplitViewColumnProps) {
  return <SafeAreaProvider>{children}</SafeAreaProvider>;
}

function size(container: number, preferred: number | undefined, min = 0, max = container) {
  const width =
    preferred && preferred > 0 ? (preferred <= 1 ? preferred * container : preferred) : min;
  return Math.min(container, Math.max(0, min, Math.min(width, max)));
}

function event<T extends object>(nativeEvent: T) {
  return { nativeEvent } as NativeSyntheticEvent<T>;
}

// RNOH Screens consumes system back in NavDestination before the RN BackHandler.
// Only protect the enclosing route while an inner column or inspector can close.
function ColumnBackGuard({ onBack }: { onBack: () => void }) {
  const navigation = useNavigation();
  usePreventRemove(true, ({ data }) => {
    if (
      data.action.type === 'GO_BACK' ||
      (data.action.type === 'POP' &&
        (!data.action.payload ||
          !('count' in data.action.payload) ||
          data.action.payload.count === 1))
    )
      onBack();
    else navigation.dispatch(data.action);
  });
  return null;
}

function SplitViewNavigator({
  ref,
  children,
  style,
  columnMetrics: m = {},
  preferredDisplayMode = 'automatic',
  preferredSplitBehavior = 'automatic',
  topColumnForCollapsing = 'secondary',
  primaryEdge = 'leading',
  displayModeButtonVisibility = 'automatic',
  showSecondaryToggleButton,
  showInspector,
  onInspectorHide,
  onCollapse,
  onExpand,
  onDisplayModeWillChange,
  primaryBackgroundStyle,
  colorScheme,
  onLayout,
  orientation,
  presentsWithGesture = true,
  ...viewProps
}: SplitViewProps) {
  if (useContext(WithinSplitView))
    throw new Error('There can only be one SplitView in the navigation hierarchy.');
  const nodes = React.Children.toArray(children);
  const columns = nodes.filter((child) => isValidElement(child) && child.type === SplitViewColumn);
  const inspectors = nodes.filter(
    (child) => isValidElement(child) && child.type === SplitViewInspector
  );
  if (columns.length > 2 || inspectors.length > 1)
    throw new Error('SplitView supports at most two columns and one inspector.');
  if (columns.length + inspectors.length !== nodes.length)
    console.warn('Use only SplitView.Column and SplitView.Inspector inside SplitView.');

  const window = useWindowDimensions();
  const [measured, measure] = useState(0);
  const width = measured || window.width;
  const scheme = useColorScheme();
  const dark = (colorScheme && colorScheme !== 'inherit' ? colorScheme : scheme) === 'dark';
  const backgroundColor = dark ? '#151517' : '#ffffff';
  const borderColor = dark ? '#424248' : '#d9d9df';
  const primaryWidth = size(
    width,
    m.preferredPrimaryColumnWidthOrFraction ?? 0.3,
    m.minimumPrimaryColumnWidth ?? (m.preferredPrimaryColumnWidthOrFraction ? 0 : 220),
    m.maximumPrimaryColumnWidth ?? 360
  );
  const supplementaryWidth = size(
    width,
    m.preferredSupplementaryColumnWidthOrFraction ?? 0.25,
    m.minimumSupplementaryColumnWidth ?? (m.preferredSupplementaryColumnWidthOrFraction ? 0 : 200),
    m.maximumSupplementaryColumnWidth ?? 340
  );
  const inspectorWidth = size(
    width,
    m.preferredInspectorColumnWidthOrFraction ?? 0.25,
    m.minimumInspectorColumnWidth ?? (m.preferredInspectorColumnWidthOrFraction ? 0 : 240),
    m.maximumInspectorColumnWidth ?? 360
  );
  const detailWidth = size(
    width,
    m.preferredSecondaryColumnWidthOrFraction,
    m.minimumSecondaryColumnWidth ?? 320
  );
  const compact = columns.length > 0 && width < primaryWidth + detailWidth;
  const [selected, select] = useState<Column>(topColumnForCollapsing);
  const [expanded, setExpanded] = useState(preferredDisplayMode !== 'secondaryOnly');
  const [dismissed, dismiss] = useState(false);
  const pathname = usePathname();
  const focused = useIsFocused();
  const lastPath = useRef(pathname);
  const previous = useRef({ compact, mode: 'automatic' as Mode, inspector: false });
  const inspector = !!showInspector && inspectors.length > 0 && !dismissed;
  const overlay = preferredSplitBehavior === 'overlay' || preferredDisplayMode.includes('Over');
  const displace =
    preferredSplitBehavior === 'displace' || preferredDisplayMode === 'twoDisplaceSecondary';
  const sidebars = expanded && !compact && columns.length > 0;
  const fitsBoth =
    width >= primaryWidth + supplementaryWidth + (overlay || displace ? 0 : detailWidth);
  const both =
    sidebars && columns.length === 2 && fitsBoth && !preferredDisplayMode.startsWith('one');
  const active = selected === 'supplementary' && columns.length < 2 ? 'primary' : selected;
  const primary =
    columns.length > 0 &&
    (compact ? active === 'primary' : sidebars && (both || active !== 'supplementary'));
  const supplementary =
    columns.length > 1 && (compact ? active === 'supplementary' : sidebars && (both || !primary));
  const sideWidth = (primary ? primaryWidth : 0) + (supplementary ? supplementaryWidth : 0);
  const modalInspector = inspector && (compact || width < sideWidth + detailWidth + inspectorWidth);
  const mode: Mode = !sidebars
    ? 'secondaryOnly'
    : both
      ? overlay
        ? 'twoOverSecondary'
        : displace
          ? 'twoDisplaceSecondary'
          : 'twoBesideSecondary'
      : overlay
        ? 'oneOverSecondary'
        : 'oneBesideSecondary';

  const show = useCallback(
    (column: Column) => {
      if (column === 'supplementary' && columns.length < 2) return;
      select(column);
      if (column !== 'secondary') setExpanded(true);
      else if (overlay || displace) setExpanded(false);
    },
    [columns.length, overlay, displace]
  );
  useImperativeHandle(ref, () => ({ show }), [show]);
  useLayoutEffect(() => {
    setExpanded(preferredDisplayMode !== 'secondaryOnly');
  }, [preferredDisplayMode]);
  useLayoutEffect(() => {
    if (compact) select(topColumnForCollapsing);
  }, [compact, topColumnForCollapsing]);
  useLayoutEffect(() => {
    if (focused && lastPath.current !== pathname && (compact || overlay || displace))
      show('secondary');
    lastPath.current = pathname;
  }, [pathname, compact, overlay, displace, focused, show]);
  useLayoutEffect(() => {
    if (!showInspector) dismiss(false);
  }, [showInspector]);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { compact, mode, inspector };
    if (before.compact !== compact) (compact ? onCollapse : onExpand)?.(event({}));
    if (before.mode !== mode)
      onDisplayModeWillChange?.(event({ currentDisplayMode: before.mode, nextDisplayMode: mode }));
    if (before.inspector && !inspector) onInspectorHide?.(event({}));
  }, [compact, mode, inspector, onCollapse, onExpand, onDisplayModeWillChange, onInspectorHide]);

  const drawerOpen = compact ? primary || supplementary : sidebars && (overlay || displace);
  const initialColumn =
    topColumnForCollapsing === 'supplementary' && columns.length < 2
      ? 'primary'
      : topColumnForCollapsing;
  const canDismiss = compact ? active !== initialColumn : drawerOpen;
  const preventContext = useContext(PreventRemoveContext);
  const route = useContext(NavigationRouteContext);
  const intercept = focused && (canDismiss || modalInspector);
  const dismissColumn = useCallback(() => {
    if (modalInspector) dismiss(true);
    else show(compact ? initialColumn : 'secondary');
    return true;
  }, [modalInspector, show, compact, initialColumn]);
  useEffect(() => {
    if (!intercept) return;
    const back = BackHandler.addEventListener('hardwareBackPress', dismissColumn);
    return () => back.remove();
  }, [intercept, dismissColumn]);

  const trailing = primaryEdge === 'trailing';
  const visible = drawerOpen || sidebars;
  const toggleSidebar = useCallback(() => {
    if (compact) show(drawerOpen ? 'secondary' : 'primary');
    else {
      select('primary');
      setExpanded(!expanded);
    }
  }, [compact, drawerOpen, show, expanded]);
  // Open from the sidebar edge. Leave vertical movements and the opposite
  // direction to the detail view and the system back gesture.
  const pan = useMemo(() => {
    const sign = trailing !== I18nManager.isRTL ? -1 : 1;
    return PanResponder.create({
      onMoveShouldSetPanResponder: (e, { dx, dy }) => {
        if (
          !presentsWithGesture ||
          modalInspector ||
          !columns.length ||
          Math.abs(dx) < 14 ||
          Math.abs(dx) <= Math.abs(dy) * 1.5
        )
          return false;
        const offset = sign === 1 ? e.nativeEvent.pageX : window.width - e.nativeEvent.pageX;
        const start = offset - dx * sign;
        return (
          dx * sign * (visible ? -1 : 1) > 0 &&
          start >= 0 &&
          start <= (visible ? Math.max(sideWidth, 48) : 48)
        );
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        if (dx * sign * (visible ? -1 : 1) > 0 && (Math.abs(dx) > 48 || Math.abs(vx) > 0.5))
          toggleSidebar();
      },
    });
  }, [
    trailing,
    presentsWithGesture,
    modalInspector,
    columns.length,
    window.width,
    visible,
    sideWidth,
    toggleSidebar,
  ]);
  const toggle =
    columns.length > 0 &&
    displayModeButtonVisibility !== 'never' &&
    (displayModeButtonVisibility === 'always' || showSecondaryToggleButton !== false);
  function button(label: string, symbol: string, action: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={action}
        style={styles.button}>
        <Text style={{ fontSize: 22, color: dark ? '#e8e8ef' : '#262630' }}>{symbol}</Text>
      </Pressable>
    );
  }
  const order = trailing ? 'row-reverse' : 'row';
  const hiddenDetail = compact && (primary || supplementary);
  return (
    <WithinSplitView.Provider value>
      {intercept && preventContext && route && <ColumnBackGuard onBack={dismissColumn} />}
      <View
        {...viewProps}
        style={[styles.host, { backgroundColor }, style]}
        onLayout={(e) => {
          if (e.nativeEvent.layout.width > 0) measure(e.nativeEvent.layout.width);
          onLayout?.(e);
        }}>
        {toggle && (
          <View style={[styles.tools, { flexDirection: order, borderColor }]}>
            {button(visible ? 'Hide sidebar' : 'Show sidebar', '☰', toggleSidebar)}
            {columns.length === 2 &&
              !both &&
              button('Show supplementary', '☷', () => show('supplementary'))}
          </View>
        )}
        <View style={[styles.host, { flexDirection: order }]} {...pan.panHandlers}>
          <View
            style={[
              { flexDirection: order, backgroundColor, width: compact ? width : sideWidth },
              !primary && !supplementary && styles.hidden,
              overlay && !compact && [styles.overlay, trailing ? { end: 0 } : { start: 0 }],
            ]}>
            <View
              style={[
                styles.column,
                { borderColor, width: compact ? width : primaryWidth },
                primaryBackgroundStyle === 'sidebar' && {
                  backgroundColor: dark ? '#24242a' : '#f5f5fa',
                },
                !primary && styles.hidden,
              ]}>
              {columns[0]}
            </View>
            <View
              style={[
                styles.column,
                { borderColor, width: compact ? width : supplementaryWidth },
                !supplementary && styles.hidden,
              ]}>
              {columns[1]}
            </View>
          </View>
          <View
            style={[displace && sidebars ? { width } : styles.host, hiddenDetail && styles.hidden]}>
            <IsWithinLayoutContext.Provider value>
              <Slot />
            </IsWithinLayoutContext.Provider>
          </View>
          {inspector && (
            <View
              style={[
                styles.column,
                { width: inspectorWidth, backgroundColor, borderColor },
                modalInspector && [StyleSheet.absoluteFill, { width, zIndex: 3 }],
              ]}>
              {modalInspector && button('Close inspector', '×', () => dismiss(true))}
              {inspectors[0]}
            </View>
          )}
        </View>
      </View>
    </WithinSplitView.Provider>
  );
}

export const SplitView = Object.assign(SplitViewNavigator, {
  Column: SplitViewColumn,
  Inspector: SplitViewInspector,
});
const styles = StyleSheet.create({
  host: { flex: 1, overflow: 'hidden' },
  column: { borderEndWidth: StyleSheet.hairlineWidth },
  hidden: { display: 'none' },
  overlay: { position: 'absolute', top: 0, bottom: 0, zIndex: 2 },
  tools: { borderBottomWidth: StyleSheet.hairlineWidth },
  button: { height: 44, width: 48, alignItems: 'center', justifyContent: 'center' },
});
