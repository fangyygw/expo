import { requireNativeModule, requireNativeView } from 'expo';
import {
  Children,
  createElement,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  I18nManager,
  Image as RNImage,
  requireNativeComponent,
  StyleSheet,
  useColorScheme,
  View,
  type ColorValue,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { toArgbHex, type ArkModifier, type ArkModifierEntry } from './modifiers/types';
import type {
  ArkActionSheetItem,
  ArkChipGroupItem,
  ArkDialogButton,
  ArkGaugeStop,
  ArkListDivider,
  ArkMenuItem,
  ArkRefreshState,
  CheckboxGroupChangeEvent,
  HostProps,
  ListRef,
  ScrollRef,
  SearchRef,
  ShowToastOptions,
  SwiperRef,
  TabsRef,
  TextAreaRef,
  TextInputRef,
  TimePickerChangeEvent,
} from './types';

export interface SerializedArkNode {
  id: string;
  type: string;
  props: Record<string, unknown>;
  modifiers: ArkModifierEntry[];
  children: SerializedArkNode[];
  extraChildren?: SerializedArkNode[];
  headerNode?: SerializedArkNode;
  footerNode?: SerializedArkNode;
}

type NodeHandlers = Record<string, (value: unknown) => void>;

type SlotRegistration = {
  slotId: string;
  nodeId: string;
  content: ReactNode;
  matchContentsHorizontal: boolean;
  matchContentsVertical: boolean;
  style?: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
};

type RefRegistration = {
  ref: Ref<unknown>;
  nodeId: string;
  type: string;
};

type CollectContext = {
  hostPrefix: string;
  handlers: Map<string, NodeHandlers>;
  slots: SlotRegistration[];
  refs: RefRegistration[];
  slotMeasurements: Record<string, { width: number; height: number }>;
  theme?: Record<string, unknown>;
  isDark: boolean;
  matchVertical: boolean;
  matchHorizontal: boolean;
  refreshingMap: Record<string, boolean>;
  refreshGenMap: Record<string, number>;
  triggerRefresh: (nodeId: string, fn: () => void | Promise<void>) => void;
  uncontrolledTexts: Record<string, string>;
  setUncontrolledText: (nodeId: string, text: string) => void;
};

export interface ArkExpandContext {
  theme?: Record<string, unknown>;
  isDark: boolean;
  matchVertical: boolean;
  matchHorizontal: boolean;
  pathId: string;
  getUncontrolledText: (fallback: string) => string;
  setUncontrolledText: (text: string) => void;
  isRefreshing: () => boolean;
  getRefreshGen: () => number;
  triggerRefresh: (fn: () => void | Promise<void>) => void;
}

export type ArkCompositeType<P> = ((props: P) => ReactElement | null) & {
  $$arkExpand: (props: P, ctx: ArkExpandContext) => ReactNode;
};

type ExpoSurfaceProps = ViewProps & {
  expoName: string;
  expoProps: Record<string, unknown>;
  expoViewId: string;
};

let hostIdCounter = 0;

function getExpoSurface(): ComponentType<ExpoSurfaceProps> {
  const g = globalThis as { __expoSurfaceComp?: ComponentType<ExpoSurfaceProps> };
  if (!g.__expoSurfaceComp) {
    g.__expoSurfaceComp = requireNativeComponent<ExpoSurfaceProps>('ExpoSurface');
  }
  return g.__expoSurfaceComp;
}

const ArkHostNative = requireNativeView<Record<string, unknown>>('ExpoUI', 'ArkHost');

type ArkComponentType<P> = ((props: P) => ReactElement | null) & {
  $$arkType: string;
};

function assignRef(ref: Ref<unknown> | undefined, value: unknown): void {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
  } else if (typeof ref === 'object' && 'current' in ref) {
    (ref as { current: unknown }).current = value;
  }
}

function flattenText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    return node.map(flattenText).join('');
  }
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode } | undefined;
    if (props && props.children !== undefined) {
      return flattenText(props.children);
    }
  }
  return '';
}

function isPureTextChildren(node: ReactNode): boolean {
  if (node == null || typeof node === 'boolean') return true;
  if (typeof node === 'string' || typeof node === 'number') return true;
  if (Array.isArray(node)) {
    return node.every(isPureTextChildren);
  }
  return false;
}

function serializeDivider(divider?: ArkListDivider): Record<string, unknown> | undefined {
  if (!divider) return undefined;
  return {
    strokeWidth: divider.strokeWidth ?? 1,
    color: toArgbHex(divider.color),
    startMargin: divider.startMargin,
    endMargin: divider.endMargin,
  };
}

function serializeMenuItems(items?: ArkMenuItem[]): Array<Record<string, unknown>> {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    labelInfo: item.labelInfo,
    icon: item.icon,
    selected: item.selected === true,
    destructive: item.destructive === true,
    disabled: item.disabled === true,
    subitems: item.subitems?.length ? serializeMenuItems(item.subitems) : undefined,
  }));
}

function resolveImageSource(source: unknown): string {
  if (typeof source === 'string') return source;
  if (typeof source === 'number') {
    const resolved = RNImage.resolveAssetSource?.(source);
    return resolved?.uri ?? '';
  }
  if (source && typeof source === 'object' && 'uri' in source) {
    const uri = (source as { uri?: unknown }).uri;
    return typeof uri === 'string' ? uri : '';
  }
  return '';
}

function serializeModifiers(
  nodeId: string,
  modifiers: Array<ArkModifier | false | null | undefined> | undefined,
  nodeHandlers: NodeHandlers
): ArkModifierEntry[] {
  const entries: ArkModifierEntry[] = [];
  if (!Array.isArray(modifiers)) return entries;
  for (const mod of modifiers) {
    if (!mod || !mod.__arkModifier) continue;
    entries.push(mod.entry);
    if (mod.eventName && typeof mod.handler === 'function') {
      const handler = mod.handler;
      nodeHandlers[mod.eventName] = () => handler();
    }
  }
  return entries;
}

function bindFontWeight(out: Record<string, unknown>, value: unknown): void {
  if (typeof value === 'number') {
    out.fontWeightNum = value;
  } else if (typeof value === 'string') {
    out.fontWeight = value;
  }
}

function toTimestamp(value: unknown): number | undefined {
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : undefined;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return undefined;
}

function serializeDialogButton(
  btn: ArkDialogButton | undefined,
  fallbackId: string
): Record<string, unknown> | undefined {
  if (!btn || typeof btn.value !== 'string') return undefined;
  const out: Record<string, unknown> = {
    value: btn.value,
    actionId: btn.actionId ?? fallbackId,
  };
  if (btn.fontColor != null) out.fontColor = toArgbHex(btn.fontColor);
  if (btn.backgroundColor != null) out.backgroundColor = toArgbHex(btn.backgroundColor);
  return out;
}

function serializeElement(
  element: ReactElement,
  pathId: string,
  ctx: CollectContext
): SerializedArkNode | null {
  const elemType = element.type as Partial<
    ArkComponentType<Record<string, unknown>> & ArkCompositeType<Record<string, unknown>>
  >;
  const rawProps = (element.props ?? {}) as Record<string, unknown>;
  const elemRef = (rawProps.ref ?? (element as unknown as { ref?: Ref<unknown> }).ref) as
    | Ref<unknown>
    | undefined;
  const arkType = typeof elemType === 'function' ? elemType.$$arkType : undefined;

  if (!arkType && typeof elemType === 'function' && typeof elemType.$$arkExpand === 'function') {
    const expandProps = elemRef && rawProps.ref === undefined ? { ...rawProps, ref: elemRef } : rawProps;
    const expanded = elemType.$$arkExpand(expandProps, {
      theme: ctx.theme,
      isDark: ctx.isDark,
      matchVertical: ctx.matchVertical,
      matchHorizontal: ctx.matchHorizontal,
      pathId,
      getUncontrolledText: (fallback: string) =>
        pathId in ctx.uncontrolledTexts ? ctx.uncontrolledTexts[pathId]! : fallback,
      setUncontrolledText: (text: string) => ctx.setUncontrolledText(pathId, text),
      isRefreshing: () => ctx.refreshingMap[pathId] === true,
      getRefreshGen: () => ctx.refreshGenMap[pathId] ?? 0,
      triggerRefresh: (fn: () => void | Promise<void>) => ctx.triggerRefresh(pathId, fn),
    });
    if (expanded == null || typeof expanded === 'boolean') return null;
    if (isValidElement(expanded) && expanded.type !== Fragment) {
      return serializeElement(expanded, pathId, ctx);
    }
    const list = collectChildren(expanded, pathId, ctx);
    if (list.length === 0) return null;
    if (list.length === 1) return list[0]!;
    return {
      id: `${pathId}_grp`,
      type: 'Column',
      props: {},
      modifiers: [],
      children: list,
    };
  }

  // Native single-tree support for upstream Universal <Spacer /> without adding an overlay file.
  if (!arkType && typeof elemType === 'function' && elemType.name === 'Spacer') {
    if (rawProps.hidden === true) return null;
    const sizeVal = typeof rawProps.size === 'number' ? rawProps.size : undefined;
    const flexible = rawProps.flexible === true;
    const mods: ArkModifierEntry[] = [];
    if (typeof rawProps.testID === 'string' && rawProps.testID.length > 0) {
      mods.push({ type: 'id', strVal: rawProps.testID });
    }
    if (flexible) {
      return {
        id: pathId,
        type: 'Blank',
        props: sizeVal !== undefined ? { minNum: sizeVal } : {},
        modifiers: mods,
        children: [],
      };
    }
    mods.push({ type: 'size', widthNum: sizeVal ?? 0, heightNum: sizeVal ?? 0 });
    return {
      id: pathId,
      type: 'Column',
      props: {},
      modifiers: mods,
      children: [],
    };
  }

  if (!arkType) {
    // Allow embedding arbitrary React / RN components transparently via an implicit RNHostView slot.
    const slotId = `${ctx.hostPrefix}_slot_${pathId.replace(/[^a-zA-Z0-9_]/g, '_')}`;
    const measured = ctx.slotMeasurements[slotId];
    ctx.slots.push({
      slotId,
      nodeId: pathId,
      content: element,
      matchContentsHorizontal: true,
      matchContentsVertical: true,
    });
    return {
      id: pathId,
      type: 'RNHostView',
      props: {
        slotId,
        slotWidth: measured?.width,
        slotHeight: measured?.height,
        matchContentsHorizontal: true,
        matchContentsVertical: true,
      },
      modifiers: [],
      children: [],
    };
  }

  // Internal theme-override scope for composite children (e.g. Button content color).
  if (arkType === '__ArkThemeScope') {
    const nextCtx: CollectContext = {
      ...ctx,
      theme: { ...(ctx.theme ?? {}), ...((rawProps.theme as Record<string, unknown>) ?? {}) },
    };
    const inner = collectChildren(rawProps.children as ReactNode, pathId, nextCtx);
    if (inner.length === 0) return null;
    if (inner.length === 1) return inner[0]!;
    return {
      id: `${pathId}_scope`,
      type: 'Row',
      props: { space: 4, alignItems: 'center' },
      modifiers: [],
      children: inner,
    };
  }

  const nodeHandlers: NodeHandlers = {};
  const modifiers = serializeModifiers(
    pathId,
    rawProps.modifiers as Array<ArkModifier | false | null | undefined> | undefined,
    nodeHandlers
  );
  const props: Record<string, unknown> = {};
  let children: SerializedArkNode[] = [];
  let extraChildren: SerializedArkNode[] | undefined;
  let headerNode: SerializedArkNode | undefined;
  let footerNode: SerializedArkNode | undefined;

  if (elemRef) {
    ctx.refs.push({ ref: elemRef, nodeId: pathId, type: arkType });
  }

  switch (arkType) {
    case 'RNHostView': {
      const slotId = `${ctx.hostPrefix}_slot_${pathId.replace(/[^a-zA-Z0-9_]/g, '_')}`;
      const measured = ctx.slotMeasurements[slotId];
      const rawMatch = rawProps.matchContents;
      const mcH =
        typeof rawMatch === 'object' && rawMatch !== null
          ? Boolean((rawMatch as { horizontal?: boolean }).horizontal)
          : rawMatch === true;
      const mcV =
        typeof rawMatch === 'object' && rawMatch !== null
          ? Boolean((rawMatch as { vertical?: boolean }).vertical)
          : rawMatch !== false;
      ctx.slots.push({
        slotId,
        nodeId: pathId,
        content: rawProps.children as ReactNode,
        matchContentsHorizontal: mcH,
        matchContentsVertical: mcV,
        style: rawProps.style as StyleProp<ViewStyle>,
        onLayout: typeof rawProps.onLayout === 'function' ? (rawProps.onLayout as (e: LayoutChangeEvent) => void) : undefined,
      });
      props.slotId = slotId;
      props.matchContentsHorizontal = mcH;
      props.matchContentsVertical = mcV;
      if (measured) {
        props.slotWidth = measured.width;
        props.slotHeight = measured.height;
      }
      break;
    }

    case 'Column':
    case 'Row': {
      if (typeof rawProps.space === 'number') props.space = rawProps.space;
      if (typeof rawProps.alignItems === 'string') props.alignItems = rawProps.alignItems;
      if (typeof rawProps.justifyContent === 'string') {
        props.justifyContent = rawProps.justifyContent;
      }
      if (typeof rawProps.reverse === 'boolean') props.reverse = rawProps.reverse;
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Stack': {
      if (typeof rawProps.alignContent === 'string') props.alignContent = rawProps.alignContent;
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Scroll': {
      if (typeof rawProps.scrollable === 'string') props.scrollable = rawProps.scrollable;
      if (typeof rawProps.scrollBar === 'string') props.scrollBar = rawProps.scrollBar;
      if (rawProps.scrollBarColor != null) {
        props.scrollBarColor = toArgbHex(rawProps.scrollBarColor as ColorValue);
      }
      if (typeof rawProps.scrollBarWidth === 'number') {
        props.scrollBarWidth = rawProps.scrollBarWidth;
      }
      if (typeof rawProps.edgeEffect === 'string') props.edgeEffect = rawProps.edgeEffect;
      if (typeof rawProps.enableScrollInteraction === 'boolean') {
        props.enableScrollInteraction = rawProps.enableScrollInteraction;
      }
      if (typeof rawProps.nestedScroll === 'string') props.nestedScroll = rawProps.nestedScroll;
      if (typeof rawProps.onScroll === 'function') {
        props.hasOnScroll = true;
        const cb = rawProps.onScroll as (e: { xOffset: number; yOffset: number }) => void;
        nodeHandlers.onScroll = (val) => {
          const payload = (val ?? {}) as { xOffset?: number; yOffset?: number };
          cb({ xOffset: payload.xOffset ?? 0, yOffset: payload.yOffset ?? 0 });
        };
      }
      if (typeof rawProps.onScrollEdge === 'function') {
        props.hasOnScrollEdge = true;
        const cb = rawProps.onScrollEdge as (edge: string) => void;
        nodeHandlers.onScrollEdge = (val) => cb(String(val ?? ''));
      }
      if (typeof rawProps.onReachStart === 'function') {
        props.hasOnReachStart = true;
        const cb = rawProps.onReachStart as () => void;
        nodeHandlers.onReachStart = () => cb();
      }
      if (typeof rawProps.onReachEnd === 'function') {
        props.hasOnReachEnd = true;
        const cb = rawProps.onReachEnd as () => void;
        nodeHandlers.onReachEnd = () => cb();
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Blank': {
      if (typeof rawProps.min === 'number') props.minNum = rawProps.min;
      else if (typeof rawProps.min === 'string') props.minStr = rawProps.min;
      if (rawProps.color != null) props.color = toArgbHex(rawProps.color as ColorValue);
      break;
    }

    case 'Divider': {
      if (typeof rawProps.vertical === 'boolean') props.vertical = rawProps.vertical;
      if (typeof rawProps.strokeWidth === 'number') props.strokeWidth = rawProps.strokeWidth;
      if (rawProps.color != null) props.color = toArgbHex(rawProps.color as ColorValue);
      if (typeof rawProps.lineCap === 'string') props.lineCap = rawProps.lineCap;
      break;
    }

    case 'List': {
      if (typeof rawProps.space === 'number') props.space = rawProps.space;
      if (typeof rawProps.initialIndex === 'number') props.initialIndex = rawProps.initialIndex;
      if (typeof rawProps.listDirection === 'string') props.listDirection = rawProps.listDirection;
      if (typeof rawProps.lanes === 'number') props.lanes = rawProps.lanes;
      if (rawProps.divider) props.divider = serializeDivider(rawProps.divider as ArkListDivider);
      if (typeof rawProps.scrollBar === 'string') props.scrollBar = rawProps.scrollBar;
      if (typeof rawProps.edgeEffect === 'string') props.edgeEffect = rawProps.edgeEffect;
      if (typeof rawProps.sticky === 'string') props.sticky = rawProps.sticky;
      if (typeof rawProps.chainAnimation === 'boolean') {
        props.chainAnimation = rawProps.chainAnimation;
      }
      if (typeof rawProps.nestedScroll === 'string') props.nestedScroll = rawProps.nestedScroll;
      if (typeof rawProps.onScrollIndex === 'function') {
        props.hasOnScrollIndex = true;
        const cb = rawProps.onScrollIndex as (e: {
          start: number;
          end: number;
          center: number;
        }) => void;
        nodeHandlers.onScrollIndex = (val) => {
          const p = (val ?? {}) as { start?: number; end?: number; center?: number };
          cb({ start: p.start ?? 0, end: p.end ?? 0, center: p.center ?? 0 });
        };
      }
      if (typeof rawProps.onReachStart === 'function') {
        props.hasOnReachStart = true;
        const cb = rawProps.onReachStart as () => void;
        nodeHandlers.onReachStart = () => cb();
      }
      if (typeof rawProps.onReachEnd === 'function') {
        props.hasOnReachEnd = true;
        const cb = rawProps.onReachEnd as () => void;
        nodeHandlers.onReachEnd = () => cb();
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'ListItem': {
      if (typeof rawProps.selected === 'boolean') props.selected = rawProps.selected;
      if (typeof rawProps.selectable === 'boolean') props.selectable = rawProps.selectable;
      if (typeof rawProps.onSelect === 'function') {
        props.hasOnSelect = true;
        const cb = rawProps.onSelect as (selected: boolean) => void;
        nodeHandlers.onSelect = (val) => cb(Boolean(val));
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'ListItemGroup': {
      if (typeof rawProps.space === 'number') props.space = rawProps.space;
      if (rawProps.divider) props.divider = serializeDivider(rawProps.divider as ArkListDivider);
      if (rawProps.header != null) {
        const list = collectChildren(rawProps.header as ReactNode, `${pathId}/header`, ctx);
        if (list.length === 1) {
          headerNode = list[0];
        } else if (list.length > 1) {
          headerNode = {
            id: `${pathId}/header_wrap`,
            type: 'Column',
            props: {},
            modifiers: [],
            children: list,
          };
        }
      }
      if (rawProps.footer != null) {
        const list = collectChildren(rawProps.footer as ReactNode, `${pathId}/footer`, ctx);
        if (list.length === 1) {
          footerNode = list[0];
        } else if (list.length > 1) {
          footerNode = {
            id: `${pathId}/footer_wrap`,
            type: 'Column',
            props: {},
            modifiers: [],
            children: list,
          };
        }
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Text': {
      props.text = flattenText(rawProps.children as ReactNode);
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      bindFontWeight(props, rawProps.fontWeight);
      if (typeof rawProps.fontStyle === 'string') props.fontStyle = rawProps.fontStyle;
      if (typeof rawProps.fontFamily === 'string') props.fontFamily = rawProps.fontFamily;
      if (typeof rawProps.textAlign === 'string') props.textAlign = rawProps.textAlign;
      if (typeof rawProps.maxLines === 'number') props.maxLines = rawProps.maxLines;
      if (typeof rawProps.textOverflow === 'string') props.textOverflow = rawProps.textOverflow;
      if (typeof rawProps.lineHeight === 'number') props.lineHeight = rawProps.lineHeight;
      if (typeof rawProps.letterSpacing === 'number') props.letterSpacing = rawProps.letterSpacing;
      if (rawProps.decoration && typeof rawProps.decoration === 'object') {
        const dec = rawProps.decoration as { type?: string; color?: ColorValue };
        if (dec.type) props.decorationType = dec.type;
        if (dec.color != null) props.decorationColor = toArgbHex(dec.color);
      }
      if (typeof rawProps.textCase === 'string') props.textCase = rawProps.textCase;
      if (typeof rawProps.copyOption === 'string') props.copyOption = rawProps.copyOption;
      break;
    }

    case 'SymbolGlyph': {
      props.name = typeof rawProps.name === 'string' ? rawProps.name : 'star_fill';
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      if (Array.isArray(rawProps.fontColor)) {
        props.fontColors = (rawProps.fontColor as ColorValue[])
          .map((c) => toArgbHex(c))
          .filter((c): c is string => Boolean(c));
      } else if (rawProps.fontColor != null) {
        props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      }
      bindFontWeight(props, rawProps.fontWeight);
      if (typeof rawProps.renderingStrategy === 'string') {
        props.renderingStrategy = rawProps.renderingStrategy;
      }
      if (typeof rawProps.effectStrategy === 'string') {
        props.effectStrategy = rawProps.effectStrategy;
      }
      if (typeof rawProps.accessibilityLabel === 'string') {
        props.accessibilityText = rawProps.accessibilityLabel;
      }
      break;
    }

    case 'Image': {
      props.source = resolveImageSource(rawProps.source);
      if (typeof rawProps.objectFit === 'string') props.objectFit = rawProps.objectFit;
      if (typeof rawProps.interpolation === 'string') props.interpolation = rawProps.interpolation;
      if (typeof rawProps.renderMode === 'string') props.renderMode = rawProps.renderMode;
      if (rawProps.fillColor != null) props.fillColor = toArgbHex(rawProps.fillColor as ColorValue);
      if (typeof rawProps.alt === 'string') props.alt = rawProps.alt;
      if (typeof rawProps.autoResize === 'boolean') props.autoResize = rawProps.autoResize;
      if (typeof rawProps.draggable === 'boolean') props.draggable = rawProps.draggable;
      if (typeof rawProps.accessibilityLabel === 'string') {
        props.accessibilityText = rawProps.accessibilityLabel;
      }
      if (typeof rawProps.onComplete === 'function') {
        props.hasOnComplete = true;
        const cb = rawProps.onComplete as (e: {
          width: number;
          height: number;
          loadingStatus: number;
        }) => void;
        nodeHandlers.onComplete = (val) => {
          const p = (val ?? {}) as { width?: number; height?: number; loadingStatus?: number };
          cb({
            width: p.width ?? 0,
            height: p.height ?? 0,
            loadingStatus: p.loadingStatus ?? 0,
          });
        };
      }
      if (typeof rawProps.onError === 'function') {
        props.hasOnError = true;
        const cb = rawProps.onError as (e: { message: string }) => void;
        nodeHandlers.onError = (val) => cb({ message: String(val ?? 'Image load error') });
      }
      break;
    }

    case 'Button': {
      if (typeof rawProps.type === 'string') props.buttonType = rawProps.type;
      if (typeof rawProps.buttonStyle === 'string') props.buttonStyle = rawProps.buttonStyle;
      if (typeof rawProps.controlSize === 'string') props.controlSize = rawProps.controlSize;
      if (typeof rawProps.role === 'string') props.role = rawProps.role;
      if (typeof rawProps.stateEffect === 'boolean') props.stateEffect = rawProps.stateEffect;
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      bindFontWeight(props, rawProps.fontWeight);
      if (rawProps.children != null && !isPureTextChildren(rawProps.children as ReactNode)) {
        children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      } else {
        const text =
          typeof rawProps.label === 'string'
            ? rawProps.label
            : flattenText(rawProps.children as ReactNode);
        props.label = text;
      }
      if (typeof rawProps.onClick === 'function') {
        props.hasOnClick = true;
        const cb = rawProps.onClick as () => void;
        nodeHandlers.onClick = () => cb();
      }
      break;
    }

    case 'Toggle': {
      if (typeof rawProps.type === 'string') props.toggleType = rawProps.type;
      props.isOn = Boolean(rawProps.isOn);
      if (rawProps.selectedColor != null) {
        props.selectedColor = toArgbHex(rawProps.selectedColor as ColorValue);
      }
      if (rawProps.switchPointColor != null) {
        props.switchPointColor = toArgbHex(rawProps.switchPointColor as ColorValue);
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (isOn: boolean) => void;
        nodeHandlers.onChange = (val) => cb(Boolean(val));
      }
      if (rawProps.type === 'button' && rawProps.children != null) {
        children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      }
      break;
    }

    case 'Checkbox': {
      if (typeof rawProps.name === 'string') props.name = rawProps.name;
      if (typeof rawProps.group === 'string') props.group = rawProps.group;
      if (typeof rawProps.select === 'boolean') props.select = rawProps.select;
      if (rawProps.selectedColor != null) {
        props.selectedColor = toArgbHex(rawProps.selectedColor as ColorValue);
      }
      if (rawProps.unselectedColor != null) {
        props.unselectedColor = toArgbHex(rawProps.unselectedColor as ColorValue);
      }
      if (typeof rawProps.shape === 'string') props.shape = rawProps.shape;
      if (rawProps.mark && typeof rawProps.mark === 'object') {
        const mark = rawProps.mark as {
          strokeColor?: ColorValue;
          size?: number;
          strokeWidth?: number;
        };
        if (mark.strokeColor != null) props.markColor = toArgbHex(mark.strokeColor);
        if (typeof mark.size === 'number') props.markSize = mark.size;
        if (typeof mark.strokeWidth === 'number') props.markStrokeWidth = mark.strokeWidth;
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (selected: boolean) => void;
        nodeHandlers.onChange = (val) => cb(Boolean(val));
      }
      break;
    }

    case 'Slider': {
      props.value = typeof rawProps.value === 'number' ? rawProps.value : 0;
      if (typeof rawProps.min === 'number') props.min = rawProps.min;
      if (typeof rawProps.max === 'number') props.max = rawProps.max;
      if (typeof rawProps.step === 'number') props.step = rawProps.step;
      if (typeof rawProps.style === 'string') props.sliderStyle = rawProps.style;
      if (typeof rawProps.direction === 'string') props.direction = rawProps.direction;
      if (typeof rawProps.reverse === 'boolean') props.reverse = rawProps.reverse;
      if (typeof rawProps.showSteps === 'boolean') props.showSteps = rawProps.showSteps;
      if (typeof rawProps.showTips === 'boolean') props.showTips = rawProps.showTips;
      if (rawProps.blockColor != null) {
        props.blockColor = toArgbHex(rawProps.blockColor as ColorValue);
      }
      if (rawProps.trackColor != null) {
        props.trackColor = toArgbHex(rawProps.trackColor as ColorValue);
      }
      if (rawProps.selectedColor != null) {
        props.selectedColor = toArgbHex(rawProps.selectedColor as ColorValue);
      }
      if (typeof rawProps.trackThickness === 'number') {
        props.trackThickness = rawProps.trackThickness;
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (value: number, mode: string) => void;
        nodeHandlers.onChange = (val) => {
          const p = (val ?? {}) as { value?: number; mode?: string };
          cb(p.value ?? 0, p.mode ?? 'moving');
        };
      }
      break;
    }

    case 'SegmentButton': {
      if (typeof rawProps.type === 'string') props.segmentType = rawProps.type;
      const options = Array.isArray(rawProps.options)
        ? (rawProps.options as Array<string | { text: string; enabled?: boolean }>).map((item) =>
            typeof item === 'string'
              ? { text: item, enabled: true }
              : { text: item.text, enabled: item.enabled !== false }
          )
        : [];
      props.segmentOptions = options;
      props.selectedIndex = typeof rawProps.selectedIndex === 'number' ? rawProps.selectedIndex : 0;
      if (rawProps.tintColor != null) props.tintColor = toArgbHex(rawProps.tintColor as ColorValue);
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (rawProps.selectedFontColor != null) {
        props.selectedFontColor = toArgbHex(rawProps.selectedFontColor as ColorValue);
      }
      if (rawProps.selectedBackgroundColor != null) {
        props.selectedBackgroundColor = toArgbHex(rawProps.selectedBackgroundColor as ColorValue);
      }
      if (typeof rawProps.disabled === 'boolean') props.disabled = rawProps.disabled;
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (index: number) => void;
        nodeHandlers.onChange = (val) => cb(Number(val ?? 0));
      }
      break;
    }

    case 'Select': {
      const options = Array.isArray(rawProps.options)
        ? (rawProps.options as Array<string | { value: string; icon?: string }>).map((item) =>
            typeof item === 'string' ? { value: item } : { value: item.value, icon: item.icon }
          )
        : [];
      props.selectOptions = options;
      const idx = typeof rawProps.selected === 'number' ? rawProps.selected : 0;
      props.selectedIndex = idx;
      props.selectValue =
        typeof rawProps.value === 'string'
          ? rawProps.value
          : (options[idx]?.value ?? options[0]?.value ?? '');
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (rawProps.selectedOptionBgColor != null) {
        props.selectedOptionBgColor = toArgbHex(rawProps.selectedOptionBgColor as ColorValue);
      }
      if (rawProps.selectedOptionFontColor != null) {
        props.selectedOptionFontColor = toArgbHex(rawProps.selectedOptionFontColor as ColorValue);
      }
      if (rawProps.optionBgColor != null) {
        props.optionBgColor = toArgbHex(rawProps.optionBgColor as ColorValue);
      }
      if (rawProps.optionFontColor != null) {
        props.optionFontColor = toArgbHex(rawProps.optionFontColor as ColorValue);
      }
      if (typeof rawProps.space === 'number') props.space = rawProps.space;
      if (typeof rawProps.arrowPosition === 'string') props.arrowPosition = rawProps.arrowPosition;
      if (typeof rawProps.onSelect === 'function') {
        props.hasOnSelect = true;
        const cb = rawProps.onSelect as (index: number, value: string) => void;
        nodeHandlers.onSelect = (val) => {
          const p = (val ?? {}) as { index?: number; value?: string };
          cb(p.index ?? 0, p.value ?? '');
        };
      }
      break;
    }

    case 'TextInput': {
      if (typeof rawProps.text === 'string') props.text = rawProps.text;
      if (typeof rawProps.placeholder === 'string') props.placeholder = rawProps.placeholder;
      if (typeof rawProps.type === 'string') props.inputType = rawProps.type;
      if (typeof rawProps.enterKeyType === 'string') props.enterKeyType = rawProps.enterKeyType;
      if (typeof rawProps.maxLength === 'number') props.maxLength = rawProps.maxLength;
      if (rawProps.placeholderColor != null) {
        props.placeholderColor = toArgbHex(rawProps.placeholderColor as ColorValue);
      }
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      bindFontWeight(props, rawProps.fontWeight);
      if (typeof rawProps.fontFamily === 'string') props.fontFamily = rawProps.fontFamily;
      if (typeof rawProps.lineHeight === 'number') props.lineHeight = rawProps.lineHeight;
      if (typeof rawProps.letterSpacing === 'number') props.letterSpacing = rawProps.letterSpacing;
      if (rawProps.caretColor != null) {
        props.caretColor = toArgbHex(rawProps.caretColor as ColorValue);
      }
      if (typeof rawProps.showPasswordIcon === 'boolean') {
        props.showPasswordIcon = rawProps.showPasswordIcon;
      }
      if (typeof rawProps.showUnderline === 'boolean') {
        props.showUnderline = rawProps.showUnderline;
      }
      if (typeof rawProps.cancelButton === 'string') props.cancelButton = rawProps.cancelButton;
      if (typeof rawProps.textAlign === 'string') props.textAlign = rawProps.textAlign;
      if (typeof rawProps.selectAllOnFocus === 'boolean') {
        props.selectAllOnFocus = rawProps.selectAllOnFocus;
      }
      if (typeof rawProps.defaultFocus === 'boolean') {
        props.defaultFocus = rawProps.defaultFocus;
      }
      if (typeof rawProps.readOnly === 'boolean') {
        props.readOnly = rawProps.readOnly;
      }
      if (typeof rawProps.onContentSizeChange === 'function') {
        props.hasOnAreaChange = true;
        const cb = rawProps.onContentSizeChange as (e: { width: number; height: number }) => void;
        nodeHandlers.onAreaChange = (val) => {
          const p = (val ?? {}) as { width?: number; height?: number };
          cb({ width: p.width ?? 0, height: p.height ?? 0 });
        };
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (val: string) => void;
        nodeHandlers.onChange = (val) => cb(String(val ?? ''));
      }
      if (typeof rawProps.onSubmit === 'function') {
        props.hasOnSubmit = true;
        const cb = rawProps.onSubmit as (enterKey: number, val: string) => void;
        nodeHandlers.onSubmit = (val) => {
          const p = (val ?? {}) as { enterKey?: number; value?: string };
          cb(p.enterKey ?? 0, p.value ?? '');
        };
      }
      if (typeof rawProps.onFocus === 'function') {
        props.hasOnFocus = true;
        const cb = rawProps.onFocus as () => void;
        nodeHandlers.onFocus = () => cb();
      }
      if (typeof rawProps.onBlur === 'function') {
        props.hasOnBlur = true;
        const cb = rawProps.onBlur as () => void;
        nodeHandlers.onBlur = () => cb();
      }
      if (typeof rawProps.onEditChange === 'function') {
        props.hasOnEditChange = true;
        const cb = rawProps.onEditChange as (editing: boolean) => void;
        nodeHandlers.onEditChange = (val) => cb(Boolean(val));
      }
      if (typeof rawProps.onSelectionChange === 'function') {
        props.hasOnSelectionChange = true;
        const cb = rawProps.onSelectionChange as (e: { start: number; end: number }) => void;
        nodeHandlers.onSelectionChange = (val) => {
          const p = (val ?? {}) as { start?: number; end?: number };
          cb({ start: p.start ?? 0, end: p.end ?? 0 });
        };
      }
      break;
    }

    case 'Search': {
      if (typeof rawProps.value === 'string') props.text = rawProps.value;
      if (typeof rawProps.placeholder === 'string') props.placeholder = rawProps.placeholder;
      if (typeof rawProps.searchButton === 'string') props.searchButton = rawProps.searchButton;
      if (rawProps.placeholderColor != null) {
        props.placeholderColor = toArgbHex(rawProps.placeholderColor as ColorValue);
      }
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      if (rawProps.caretColor != null) {
        props.caretColor = toArgbHex(rawProps.caretColor as ColorValue);
      }
      if (typeof rawProps.cancelButton === 'string') props.cancelButton = rawProps.cancelButton;
      if (typeof rawProps.enableKeyboardOnFocus === 'boolean') {
        props.enableKeyboardOnFocus = rawProps.enableKeyboardOnFocus;
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (val: string) => void;
        nodeHandlers.onChange = (val) => cb(String(val ?? ''));
      }
      if (typeof rawProps.onSubmit === 'function') {
        props.hasOnSubmit = true;
        const cb = rawProps.onSubmit as (val: string) => void;
        nodeHandlers.onSubmit = (val) => cb(String(val ?? ''));
      }
      if (typeof rawProps.onFocus === 'function') {
        props.hasOnFocus = true;
        const cb = rawProps.onFocus as () => void;
        nodeHandlers.onFocus = () => cb();
      }
      if (typeof rawProps.onBlur === 'function') {
        props.hasOnBlur = true;
        const cb = rawProps.onBlur as () => void;
        nodeHandlers.onBlur = () => cb();
      }
      break;
    }

    case 'Progress': {
      props.value = typeof rawProps.value === 'number' ? rawProps.value : 0;
      if (typeof rawProps.total === 'number') props.total = rawProps.total;
      if (typeof rawProps.type === 'string') props.progressType = rawProps.type;
      if (rawProps.color != null) props.color = toArgbHex(rawProps.color as ColorValue);
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (typeof rawProps.strokeWidth === 'number') props.strokeWidth = rawProps.strokeWidth;
      if (typeof rawProps.scaleCount === 'number') props.scaleCount = rawProps.scaleCount;
      if (typeof rawProps.scaleWidth === 'number') props.scaleWidth = rawProps.scaleWidth;
      if (typeof rawProps.enableSmoothEffect === 'boolean') {
        props.enableSmoothEffect = rawProps.enableSmoothEffect;
      }
      break;
    }

    case 'LoadingProgress': {
      if (rawProps.color != null) props.color = toArgbHex(rawProps.color as ColorValue);
      if (typeof rawProps.enableLoading === 'boolean') {
        props.enableLoading = rawProps.enableLoading;
      }
      break;
    }

    case 'Sheet': {
      props.isPresented = Boolean(rawProps.isPresented);
      if (Array.isArray(rawProps.detents)) {
        const detents: string[] = [];
        const detentNums: number[] = [];
        for (const d of rawProps.detents as Array<string | number>) {
          if (typeof d === 'number') {
            detents.push('num');
            detentNums.push(d);
          } else {
            detents.push(String(d));
            detentNums.push(0);
          }
        }
        props.detents = detents;
        props.detentNums = detentNums;
      }
      if (typeof rawProps.dragBar === 'boolean') props.dragBar = rawProps.dragBar;
      if (typeof rawProps.showClose === 'boolean') props.showClose = rawProps.showClose;
      if (typeof rawProps.title === 'string') props.title = rawProps.title;
      if (typeof rawProps.subtitle === 'string') props.subtitle = rawProps.subtitle;
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (rawProps.maskColor != null) {
        props.maskColor = toArgbHex(rawProps.maskColor as ColorValue);
      }
      if (typeof rawProps.cornerRadius === 'number') {
        props.cornerRadius = rawProps.cornerRadius;
      }
      if (typeof rawProps.dismissOnBack === 'boolean') {
        props.dismissOnBack = rawProps.dismissOnBack;
      }
      if (typeof rawProps.dismissOnOutside === 'boolean') {
        props.dismissOnOutside = rawProps.dismissOnOutside;
      }
      if (typeof rawProps.preferType === 'string') props.preferType = rawProps.preferType;
      if (typeof rawProps.enableOutsideInteractive === 'boolean') {
        props.enableOutsideInteractive = rawProps.enableOutsideInteractive;
      }
      if (typeof rawProps.onDismiss === 'function') {
        props.hasOnDismiss = true;
        const cb = rawProps.onDismiss as () => void;
        nodeHandlers.onDismiss = () => cb();
      }
      if (typeof rawProps.onAppear === 'function') {
        props.hasOnAppear = true;
        const cb = rawProps.onAppear as () => void;
        nodeHandlers.onAppear = () => cb();
      }
      children = collectChildren(rawProps.children as ReactNode, `${pathId}/anchor`, ctx);
      extraChildren = collectChildren(rawProps.content as ReactNode, `${pathId}/sheet`, ctx);
      break;
    }

    case 'Menu': {
      props.menuItems = serializeMenuItems(rawProps.items as ArkMenuItem[]);
      if (typeof rawProps.title === 'string') props.title = rawProps.title;
      if (typeof rawProps.isOpen === 'boolean') props.menuOpen = rawProps.isOpen;
      if (typeof rawProps.trigger === 'string') props.trigger = rawProps.trigger;
      if (typeof rawProps.placement === 'string') props.placement = rawProps.placement;
      if (typeof rawProps.onSelect === 'function') {
        props.hasOnSelect = true;
        const cb = rawProps.onSelect as (id: string) => void;
        nodeHandlers.onSelect = (val) => cb(String(val ?? ''));
      }
      if (typeof rawProps.onAppear === 'function') {
        props.hasOnAppear = true;
        const cb = rawProps.onAppear as () => void;
        nodeHandlers.onAppear = () => cb();
      }
      if (typeof rawProps.onDisappear === 'function') {
        props.hasOnDisappear = true;
        const cb = rawProps.onDisappear as () => void;
        nodeHandlers.onDisappear = () => cb();
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Flex': {
      if (typeof rawProps.direction === 'string') props.flexDirection = rawProps.direction;
      if (typeof rawProps.wrap === 'string') props.flexWrap = rawProps.wrap;
      if (typeof rawProps.justifyContent === 'string') {
        props.justifyContent = rawProps.justifyContent;
      }
      if (typeof rawProps.alignItems === 'string') props.alignItems = rawProps.alignItems;
      if (typeof rawProps.alignContent === 'string') {
        props.alignContentFlex = rawProps.alignContent;
      }
      if (rawProps.space && typeof rawProps.space === 'object') {
        const sp = rawProps.space as { main?: number; cross?: number };
        if (typeof sp.main === 'number') props.mainSpace = sp.main;
        if (typeof sp.cross === 'number') props.crossSpace = sp.cross;
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Grid': {
      if (typeof rawProps.columnsTemplate === 'string') {
        props.columnsTemplate = rawProps.columnsTemplate;
      }
      if (typeof rawProps.rowsTemplate === 'string') props.rowsTemplate = rawProps.rowsTemplate;
      if (typeof rawProps.columnsGap === 'number') props.columnsGap = rawProps.columnsGap;
      if (typeof rawProps.rowsGap === 'number') props.rowsGap = rawProps.rowsGap;
      if (typeof rawProps.scrollBar === 'string') props.scrollBar = rawProps.scrollBar;
      if (typeof rawProps.edgeEffect === 'string') props.edgeEffect = rawProps.edgeEffect;
      if (typeof rawProps.nestedScroll === 'string') props.nestedScroll = rawProps.nestedScroll;
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'GridItem': {
      if (typeof rawProps.rowStart === 'number') props.rowStart = rawProps.rowStart;
      if (typeof rawProps.rowEnd === 'number') props.rowEnd = rawProps.rowEnd;
      if (typeof rawProps.columnStart === 'number') props.columnStart = rawProps.columnStart;
      if (typeof rawProps.columnEnd === 'number') props.columnEnd = rawProps.columnEnd;
      if (typeof rawProps.selected === 'boolean') props.selected = rawProps.selected;
      if (typeof rawProps.selectable === 'boolean') props.selectable = rawProps.selectable;
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Tabs': {
      if (typeof rawProps.barPosition === 'string') props.barPosition = rawProps.barPosition;
      if (typeof rawProps.index === 'number') props.selectedIndex = rawProps.index;
      if (typeof rawProps.vertical === 'boolean') props.vertical = rawProps.vertical;
      if (typeof rawProps.scrollable === 'boolean') props.scrollableBool = rawProps.scrollable;
      if (typeof rawProps.barMode === 'string') props.barMode = rawProps.barMode;
      if (typeof rawProps.barWidth === 'number') props.barWidthNum = rawProps.barWidth;
      else if (typeof rawProps.barWidth === 'string') props.barWidthStr = rawProps.barWidth;
      if (typeof rawProps.barHeight === 'number') props.barHeight = rawProps.barHeight;
      if (typeof rawProps.animationDuration === 'number') {
        props.animationDuration = rawProps.animationDuration;
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (idx: number) => void;
        nodeHandlers.onChange = (val) => cb(Number(val ?? 0));
      }
      if (typeof rawProps.onTabBarClick === 'function') {
        props.hasOnTabBarClick = true;
        const cb = rawProps.onTabBarClick as (idx: number) => void;
        nodeHandlers.onTabBarClick = (val) => cb(Number(val ?? 0));
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'TabContent': {
      if (typeof rawProps.tabBar === 'string') {
        props.tabTitle = rawProps.tabBar;
      } else if (rawProps.tabBar != null) {
        const barNodes = collectChildren(rawProps.tabBar as ReactNode, `${pathId}/tabBar`, ctx);
        if (barNodes.length === 1) {
          headerNode = barNodes[0];
        } else if (barNodes.length > 1) {
          headerNode = {
            id: `${pathId}/tabBar_wrap`,
            type: 'Row',
            props: { space: 4, alignItems: 'center' },
            modifiers: [],
            children: barNodes,
          };
        }
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Swiper': {
      if (typeof rawProps.index === 'number') props.selectedIndex = rawProps.index;
      if (typeof rawProps.autoPlay === 'boolean') props.autoPlay = rawProps.autoPlay;
      if (typeof rawProps.interval === 'number') props.interval = rawProps.interval;
      if (typeof rawProps.indicator === 'boolean') props.indicator = rawProps.indicator;
      if (typeof rawProps.loop === 'boolean') props.loop = rawProps.loop;
      if (typeof rawProps.duration === 'number') props.duration = rawProps.duration;
      if (typeof rawProps.vertical === 'boolean') props.vertical = rawProps.vertical;
      if (typeof rawProps.itemSpace === 'number') props.itemSpace = rawProps.itemSpace;
      if (typeof rawProps.displayCount === 'number') props.displayCount = rawProps.displayCount;
      if (typeof rawProps.disableSwipe === 'boolean') props.disableSwipe = rawProps.disableSwipe;
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (idx: number) => void;
        nodeHandlers.onChange = (val) => cb(Number(val ?? 0));
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Refresh': {
      props.refreshing = Boolean(rawProps.refreshing);
      if (typeof rawProps.refreshGen === 'number') props.refreshGen = rawProps.refreshGen;
      if (typeof rawProps.promptText === 'string') props.promptText = rawProps.promptText;
      if (typeof rawProps.pullDownRatio === 'number') props.pullDownRatio = rawProps.pullDownRatio;
      if (typeof rawProps.refreshOffset === 'number') props.refreshOffset = rawProps.refreshOffset;
      if (typeof rawProps.pullToRefresh === 'boolean') {
        props.pullToRefresh = rawProps.pullToRefresh;
      }
      if (typeof rawProps.onStateChange === 'function') {
        props.hasOnStateChange = true;
        const cb = rawProps.onStateChange as (state: ArkRefreshState) => void;
        nodeHandlers.onStateChange = (val) => cb(String(val ?? 'inactive') as ArkRefreshState);
      }
      if (typeof rawProps.onRefreshing === 'function') {
        props.hasOnRefreshing = true;
        const cb = rawProps.onRefreshing as () => void;
        nodeHandlers.onRefreshing = () => cb();
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Badge': {
      if (typeof rawProps.value === 'string') props.badgeText = rawProps.value;
      if (typeof rawProps.count === 'number') props.badgeCount = rawProps.count;
      if (typeof rawProps.maxCount === 'number') props.badgeMaxCount = rawProps.maxCount;
      if (typeof rawProps.position === 'string') props.badgePosition = rawProps.position;
      if (rawProps.badgeColor != null) {
        props.badgeColor = toArgbHex(rawProps.badgeColor as ColorValue);
      }
      if (rawProps.color != null) props.badgeTextColor = toArgbHex(rawProps.color as ColorValue);
      if (typeof rawProps.badgeSize === 'number') props.badgeSize = rawProps.badgeSize;
      if (typeof rawProps.fontSize === 'number') props.badgeFontSize = rawProps.fontSize;
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Marquee': {
      props.src = typeof rawProps.src === 'string' ? rawProps.src : '';
      if (typeof rawProps.start === 'boolean') props.marqueeStart = rawProps.start;
      if (typeof rawProps.step === 'number') props.marqueeStep = rawProps.step;
      if (typeof rawProps.loop === 'number') props.marqueeLoop = rawProps.loop;
      if (typeof rawProps.fromStart === 'boolean') props.fromStart = rawProps.fromStart;
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      bindFontWeight(props, rawProps.fontWeight);
      if (typeof rawProps.allowScale === 'boolean') props.allowScale = rawProps.allowScale;
      if (typeof rawProps.onStart === 'function') {
        props.hasOnStart = true;
        const cb = rawProps.onStart as () => void;
        nodeHandlers.onStart = () => cb();
      }
      if (typeof rawProps.onBounce === 'function') {
        props.hasOnBounce = true;
        const cb = rawProps.onBounce as () => void;
        nodeHandlers.onBounce = () => cb();
      }
      if (typeof rawProps.onFinish === 'function') {
        props.hasOnFinish = true;
        const cb = rawProps.onFinish as () => void;
        nodeHandlers.onFinish = () => cb();
      }
      break;
    }

    case 'Gauge': {
      props.value = typeof rawProps.value === 'number' ? rawProps.value : 0;
      if (typeof rawProps.min === 'number') props.min = rawProps.min;
      if (typeof rawProps.max === 'number') props.max = rawProps.max;
      if (typeof rawProps.startAngle === 'number') props.startAngle = rawProps.startAngle;
      if (typeof rawProps.endAngle === 'number') props.endAngle = rawProps.endAngle;
      if (typeof rawProps.strokeWidth === 'number') props.strokeWidth = rawProps.strokeWidth;
      if (Array.isArray(rawProps.colors)) {
        props.gaugeStops = (rawProps.colors as ArkGaugeStop[])
          .map((stop) => ({
            color: toArgbHex(stop.color) ?? '#ff0a59f7',
            weight: typeof stop.weight === 'number' ? stop.weight : 1,
          }))
          .filter((stop) => Boolean(stop.color));
      } else if (rawProps.colors != null) {
        props.color = toArgbHex(rawProps.colors as ColorValue);
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'DataPanel': {
      props.values = Array.isArray(rawProps.values)
        ? (rawProps.values as unknown[]).map((v) => Number(v) || 0)
        : [];
      if (typeof rawProps.max === 'number') props.max = rawProps.max;
      if (typeof rawProps.type === 'string') props.panelType = rawProps.type;
      if (typeof rawProps.closeEffect === 'boolean') props.closeEffect = rawProps.closeEffect;
      if (Array.isArray(rawProps.valueColors)) {
        props.valueColors = (rawProps.valueColors as ColorValue[])
          .map((c) => toArgbHex(c))
          .filter((c): c is string => Boolean(c));
      }
      if (rawProps.trackBackgroundColor != null) {
        props.trackBackgroundColor = toArgbHex(rawProps.trackBackgroundColor as ColorValue);
      }
      if (typeof rawProps.strokeWidth === 'number') props.strokeWidth = rawProps.strokeWidth;
      break;
    }

    case 'QRCode': {
      props.qrValue = typeof rawProps.value === 'string' ? rawProps.value : '';
      if (rawProps.color != null) props.color = toArgbHex(rawProps.color as ColorValue);
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (typeof rawProps.contentOpacity === 'number') {
        props.contentOpacity = rawProps.contentOpacity;
      }
      break;
    }

    case 'TextArea': {
      if (typeof rawProps.text === 'string') props.text = rawProps.text;
      if (typeof rawProps.placeholder === 'string') props.placeholder = rawProps.placeholder;
      if (typeof rawProps.enterKeyType === 'string') props.enterKeyType = rawProps.enterKeyType;
      if (typeof rawProps.maxLength === 'number') props.maxLength = rawProps.maxLength;
      if (typeof rawProps.maxLines === 'number') props.maxLines = rawProps.maxLines;
      if (typeof rawProps.showCounter === 'boolean') props.showCounter = rawProps.showCounter;
      if (rawProps.placeholderColor != null) {
        props.placeholderColor = toArgbHex(rawProps.placeholderColor as ColorValue);
      }
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      bindFontWeight(props, rawProps.fontWeight);
      if (typeof rawProps.fontFamily === 'string') props.fontFamily = rawProps.fontFamily;
      if (typeof rawProps.lineHeight === 'number') props.lineHeight = rawProps.lineHeight;
      if (typeof rawProps.letterSpacing === 'number') props.letterSpacing = rawProps.letterSpacing;
      if (rawProps.caretColor != null) {
        props.caretColor = toArgbHex(rawProps.caretColor as ColorValue);
      }
      if (typeof rawProps.textAlign === 'string') props.textAlign = rawProps.textAlign;
      if (typeof rawProps.defaultFocus === 'boolean') {
        props.defaultFocus = rawProps.defaultFocus;
      }
      if (typeof rawProps.readOnly === 'boolean') {
        props.readOnly = rawProps.readOnly;
      }
      if (typeof rawProps.onContentSizeChange === 'function') {
        props.hasOnAreaChange = true;
        const cb = rawProps.onContentSizeChange as (e: { width: number; height: number }) => void;
        nodeHandlers.onAreaChange = (val) => {
          const p = (val ?? {}) as { width?: number; height?: number };
          cb({ width: p.width ?? 0, height: p.height ?? 0 });
        };
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (val: string) => void;
        nodeHandlers.onChange = (val) => cb(String(val ?? ''));
      }
      if (typeof rawProps.onSubmit === 'function') {
        props.hasOnSubmit = true;
        const cb = rawProps.onSubmit as (enterKey: number, val: string) => void;
        nodeHandlers.onSubmit = (val) => {
          const p = (val ?? {}) as { enterKey?: number; value?: string };
          cb(p.enterKey ?? 0, p.value ?? '');
        };
      }
      if (typeof rawProps.onFocus === 'function') {
        props.hasOnFocus = true;
        const cb = rawProps.onFocus as () => void;
        nodeHandlers.onFocus = () => cb();
      }
      if (typeof rawProps.onBlur === 'function') {
        props.hasOnBlur = true;
        const cb = rawProps.onBlur as () => void;
        nodeHandlers.onBlur = () => cb();
      }
      if (typeof rawProps.onEditChange === 'function') {
        props.hasOnEditChange = true;
        const cb = rawProps.onEditChange as (editing: boolean) => void;
        nodeHandlers.onEditChange = (val) => cb(Boolean(val));
      }
      if (typeof rawProps.onSelectionChange === 'function') {
        props.hasOnSelectionChange = true;
        const cb = rawProps.onSelectionChange as (e: { start: number; end: number }) => void;
        nodeHandlers.onSelectionChange = (val) => {
          const p = (val ?? {}) as { start?: number; end?: number };
          cb({ start: p.start ?? 0, end: p.end ?? 0 });
        };
      }
      break;
    }

    case 'Radio': {
      props.radioValue = typeof rawProps.value === 'string' ? rawProps.value : '';
      props.group = typeof rawProps.group === 'string' ? rawProps.group : 'default';
      props.checked = Boolean(rawProps.checked);
      if (typeof rawProps.indicatorType === 'string') props.indicatorType = rawProps.indicatorType;
      if (rawProps.checkedBackgroundColor != null) {
        props.checkedBackgroundColor = toArgbHex(rawProps.checkedBackgroundColor as ColorValue);
      }
      if (rawProps.uncheckedBorderColor != null) {
        props.uncheckedBorderColor = toArgbHex(rawProps.uncheckedBorderColor as ColorValue);
      }
      if (rawProps.indicatorColor != null) {
        props.indicatorColor = toArgbHex(rawProps.indicatorColor as ColorValue);
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (checked: boolean) => void;
        nodeHandlers.onChange = (val) => cb(Boolean(val));
      }
      break;
    }

    case 'CheckboxGroup': {
      props.group = typeof rawProps.group === 'string' ? rawProps.group : 'default';
      if (typeof rawProps.selectAll === 'boolean') props.selectAll = rawProps.selectAll;
      if (rawProps.selectedColor != null) {
        props.selectedColor = toArgbHex(rawProps.selectedColor as ColorValue);
      }
      if (rawProps.unselectedColor != null) {
        props.unselectedColor = toArgbHex(rawProps.unselectedColor as ColorValue);
      }
      if (typeof rawProps.shape === 'string') props.shape = rawProps.shape;
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (event: CheckboxGroupChangeEvent) => void;
        nodeHandlers.onChange = (val) => {
          const p = (val ?? {}) as { name?: string[]; status?: string };
          cb({
            name: Array.isArray(p.name) ? p.name.map(String) : [],
            status: (p.status === 'all' || p.status === 'part' ? p.status : 'none') as
              | 'all'
              | 'part'
              | 'none',
          });
        };
      }
      break;
    }

    case 'Chip': {
      props.label = typeof rawProps.label === 'string' ? rawProps.label : '';
      if (typeof rawProps.size === 'string') props.chipSize = rawProps.size;
      if (rawProps.enabled === false) props.disabled = true;
      if (typeof rawProps.activated === 'boolean') props.activated = rawProps.activated;
      if (typeof rawProps.allowClose === 'boolean') props.allowClose = rawProps.allowClose;
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (rawProps.activatedFontColor != null) {
        props.activatedFontColor = toArgbHex(rawProps.activatedFontColor as ColorValue);
      }
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (rawProps.activatedBackgroundColor != null) {
        props.activatedBackgroundColor = toArgbHex(
          rawProps.activatedBackgroundColor as ColorValue
        );
      }
      if (typeof rawProps.onClick === 'function') {
        props.hasOnClick = true;
        const cb = rawProps.onClick as () => void;
        nodeHandlers.onClick = () => cb();
      }
      if (typeof rawProps.onClose === 'function') {
        props.hasOnClose = true;
        const cb = rawProps.onClose as () => void;
        nodeHandlers.onClose = () => cb();
      }
      break;
    }

    case 'ChipGroup': {
      const items = Array.isArray(rawProps.items)
        ? (rawProps.items as Array<string | ArkChipGroupItem>).map((entry) =>
            typeof entry === 'string'
              ? { label: entry, allowClose: false }
              : { label: entry.label, allowClose: entry.allowClose === true }
          )
        : [];
      props.chipItems = items;
      if (Array.isArray(rawProps.selectedIndexes)) {
        props.selectedIndexes = (rawProps.selectedIndexes as unknown[]).map((v) => Number(v) || 0);
      }
      if (typeof rawProps.multiple === 'boolean') props.multiple = rawProps.multiple;
      if (typeof rawProps.size === 'string') props.chipSize = rawProps.size;
      if (typeof rawProps.itemSpace === 'number') props.itemSpaceNum = rawProps.itemSpace;
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (rawProps.selectedFontColor != null) {
        props.selectedFontColor = toArgbHex(rawProps.selectedFontColor as ColorValue);
      }
      if (rawProps.selectedBackgroundColor != null) {
        props.selectedBackgroundColor = toArgbHex(rawProps.selectedBackgroundColor as ColorValue);
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (indexes: number[]) => void;
        nodeHandlers.onChange = (val) => {
          cb(Array.isArray(val) ? val.map((v) => Number(v) || 0) : []);
        };
      }
      break;
    }

    case 'Counter': {
      if (typeof rawProps.enableInc === 'boolean') props.enableInc = rawProps.enableInc;
      if (typeof rawProps.enableDec === 'boolean') props.enableDec = rawProps.enableDec;
      if (typeof rawProps.onInc === 'function') {
        props.hasOnInc = true;
        const cb = rawProps.onInc as () => void;
        nodeHandlers.onInc = () => cb();
      }
      if (typeof rawProps.onDec === 'function') {
        props.hasOnDec = true;
        const cb = rawProps.onDec as () => void;
        nodeHandlers.onDec = () => cb();
      }
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
    }

    case 'Rating': {
      props.rating = typeof rawProps.rating === 'number' ? rawProps.rating : 0;
      if (typeof rawProps.indicator === 'boolean') props.isIndicator = rawProps.indicator;
      if (typeof rawProps.stars === 'number') props.stars = rawProps.stars;
      if (typeof rawProps.stepSize === 'number') props.stepSize = rawProps.stepSize;
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (rating: number) => void;
        nodeHandlers.onChange = (val) => cb(Number(val ?? 0));
      }
      break;
    }

    case 'TextPicker': {
      const range = rawProps.range;
      if (Array.isArray(range) && range.length > 0 && Array.isArray(range[0])) {
        props.pickerMultiRange = (range as unknown[][]).map((col) => col.map(String));
        if (Array.isArray(rawProps.selected)) {
          props.selectedIndices = (rawProps.selected as unknown[]).map((v) => Number(v) || 0);
        }
      } else if (Array.isArray(range)) {
        props.pickerRange = (range as unknown[]).map(String);
        if (typeof rawProps.selected === 'number') {
          props.selectedIndex = rawProps.selected;
        }
      }
      if (typeof rawProps.canLoop === 'boolean') props.canLoop = rawProps.canLoop;
      if (typeof rawProps.defaultPickerItemHeight === 'number') {
        props.defaultPickerItemHeight = rawProps.defaultPickerItemHeight;
      }
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (
          value: string | string[],
          index: number | number[]
        ) => void;
        nodeHandlers.onChange = (val) => {
          const p = (val ?? {}) as { value?: string | string[]; index?: number | number[] };
          cb(p.value ?? '', p.index ?? 0);
        };
      }
      break;
    }

    case 'DatePicker': {
      const startTs = toTimestamp(rawProps.start);
      const endTs = toTimestamp(rawProps.end);
      const selTs = toTimestamp(rawProps.selected);
      if (startTs !== undefined) props.startTimestamp = startTs;
      if (endTs !== undefined) props.endTimestamp = endTs;
      if (selTs !== undefined) props.selectedTimestamp = selTs;
      if (typeof rawProps.lunar === 'boolean') props.lunar = rawProps.lunar;
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (date: Date) => void;
        nodeHandlers.onChange = (val) => cb(new Date(Number(val ?? Date.now())));
      }
      break;
    }

    case 'TimePicker': {
      const selTs = toTimestamp(rawProps.selected);
      if (selTs !== undefined) props.selectedTimestamp = selTs;
      if (typeof rawProps.format === 'string') props.timeFormat = rawProps.format;
      if (typeof rawProps.useMilitaryTime === 'boolean') {
        props.useMilitaryTime = rawProps.useMilitaryTime;
      }
      if (typeof rawProps.loop === 'boolean') props.loop = rawProps.loop;
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (event: TimePickerChangeEvent) => void;
        nodeHandlers.onChange = (val) => {
          const p = (val ?? {}) as {
            hour?: number;
            minute?: number;
            second?: number;
            timestamp?: number;
          };
          cb({
            hour: p.hour ?? 0,
            minute: p.minute ?? 0,
            second: p.second ?? 0,
            date: new Date(p.timestamp ?? Date.now()),
          });
        };
      }
      break;
    }

    case 'CalendarPicker': {
      const selTs = toTimestamp(rawProps.selected);
      if (selTs !== undefined) props.selectedTimestamp = selTs;
      if (typeof rawProps.hintRadius === 'number') props.hintRadius = rawProps.hintRadius;
      if (typeof rawProps.edgeAlign === 'string') props.edgeAlign = rawProps.edgeAlign;
      if (rawProps.fontColor != null) props.fontColor = toArgbHex(rawProps.fontColor as ColorValue);
      if (typeof rawProps.fontSize === 'number') props.fontSize = rawProps.fontSize;
      if (typeof rawProps.onChange === 'function') {
        props.hasOnChange = true;
        const cb = rawProps.onChange as (date: Date) => void;
        nodeHandlers.onChange = (val) => cb(new Date(Number(val ?? Date.now())));
      }
      break;
    }

    case 'Popup': {
      props.popupOpen = Boolean(rawProps.isOpen);
      if (typeof rawProps.message === 'string') props.message = rawProps.message;
      if (typeof rawProps.placement === 'string') props.placement = rawProps.placement;
      if (typeof rawProps.enableArrow === 'boolean') props.enableArrow = rawProps.enableArrow;
      if (rawProps.popupColor != null) {
        props.popupColor = toArgbHex(rawProps.popupColor as ColorValue);
      }
      if (typeof rawProps.mask === 'boolean') props.mask = rawProps.mask;
      if (typeof rawProps.autoCancel === 'boolean') props.autoCancel = rawProps.autoCancel;
      if (typeof rawProps.radius === 'number') props.radiusNum = rawProps.radius;
      const pBtn = rawProps.primaryButton as ArkDialogButton | undefined;
      const sBtn = rawProps.secondaryButton as ArkDialogButton | undefined;
      const pSpec = serializeDialogButton(pBtn, 'primary');
      const sSpec = serializeDialogButton(sBtn, 'secondary');
      if (pSpec) props.primaryButton = pSpec;
      if (sSpec) props.secondaryButton = sSpec;
      const onAction = rawProps.onAction as ((id: string) => void) | undefined;
      if (onAction || pBtn?.onClick || sBtn?.onClick) {
        props.hasOnAction = true;
        nodeHandlers.onAction = (val) => {
          const actionId = String(val ?? '');
          if (pBtn && actionId === (pBtn.actionId ?? 'primary')) {
            pBtn.onClick?.();
          } else if (sBtn && actionId === (sBtn.actionId ?? 'secondary')) {
            sBtn.onClick?.();
          }
          onAction?.(actionId);
        };
      }
      if (typeof rawProps.onStateChange === 'function') {
        props.hasOnStateChange = true;
        const cb = rawProps.onStateChange as (visible: boolean) => void;
        nodeHandlers.onStateChange = (val) => cb(Boolean(val));
      }
      children = collectChildren(rawProps.children as ReactNode, `${pathId}/anchor`, ctx);
      if (rawProps.content != null) {
        extraChildren = collectChildren(rawProps.content as ReactNode, `${pathId}/popup`, ctx);
      }
      break;
    }

    case 'AlertDialog': {
      props.isPresented = Boolean(rawProps.isPresented);
      if (typeof rawProps.title === 'string') props.title = rawProps.title;
      if (typeof rawProps.subtitle === 'string') props.subtitle = rawProps.subtitle;
      if (typeof rawProps.message === 'string') props.message = rawProps.message;
      if (typeof rawProps.autoCancel === 'boolean') props.autoCancel = rawProps.autoCancel;
      if (typeof rawProps.alignment === 'string') props.dialogAlignment = rawProps.alignment;
      const confirmBtn = rawProps.confirmButton as ArkDialogButton | undefined;
      const pBtn = rawProps.primaryButton as ArkDialogButton | undefined;
      const sBtn = rawProps.secondaryButton as ArkDialogButton | undefined;
      const cSpec = serializeDialogButton(confirmBtn, 'confirm');
      const pSpec = serializeDialogButton(pBtn, 'primary');
      const sSpec = serializeDialogButton(sBtn, 'secondary');
      if (cSpec) props.confirmButton = cSpec;
      if (pSpec) props.primaryButton = pSpec;
      if (sSpec) props.secondaryButton = sSpec;
      const onAction = rawProps.onAction as ((id: string) => void) | undefined;
      if (onAction || confirmBtn?.onClick || pBtn?.onClick || sBtn?.onClick) {
        props.hasOnAction = true;
        nodeHandlers.onAction = (val) => {
          const actionId = String(val ?? '');
          if (confirmBtn && actionId === (confirmBtn.actionId ?? 'confirm')) {
            confirmBtn.onClick?.();
          } else if (pBtn && actionId === (pBtn.actionId ?? 'primary')) {
            pBtn.onClick?.();
          } else if (sBtn && actionId === (sBtn.actionId ?? 'secondary')) {
            sBtn.onClick?.();
          }
          onAction?.(actionId);
        };
      }
      if (typeof rawProps.onDismiss === 'function') {
        props.hasOnDismiss = true;
        const cb = rawProps.onDismiss as () => void;
        nodeHandlers.onDismiss = () => cb();
      }
      break;
    }

    case 'ActionSheet': {
      props.isPresented = Boolean(rawProps.isPresented);
      if (typeof rawProps.title === 'string') props.title = rawProps.title;
      if (typeof rawProps.subtitle === 'string') props.subtitle = rawProps.subtitle;
      if (typeof rawProps.message === 'string') props.message = rawProps.message;
      if (typeof rawProps.autoCancel === 'boolean') props.autoCancel = rawProps.autoCancel;
      if (typeof rawProps.alignment === 'string') props.dialogAlignment = rawProps.alignment;
      if (typeof rawProps.confirmText === 'string') props.confirmText = rawProps.confirmText;
      const rawSheets = Array.isArray(rawProps.sheets)
        ? (rawProps.sheets as ArkActionSheetItem[])
        : [];
      props.sheets = rawSheets.map((item) => ({
        id: item.id ?? item.title,
        title: item.title,
      }));
      const onSelect = rawProps.onSelect as ((id: string) => void) | undefined;
      if (onSelect || rawSheets.some((s) => typeof s.onSelect === 'function')) {
        props.hasOnSelect = true;
        nodeHandlers.onSelect = (val) => {
          const selectedId = String(val ?? '');
          const matched = rawSheets.find((s) => (s.id ?? s.title) === selectedId);
          matched?.onSelect?.();
          onSelect?.(selectedId);
        };
      }
      if (typeof rawProps.onDismiss === 'function') {
        props.hasOnDismiss = true;
        const cb = rawProps.onDismiss as () => void;
        nodeHandlers.onDismiss = () => cb();
      }
      break;
    }

    case 'CustomDialog': {
      props.isPresented = Boolean(rawProps.isPresented);
      if (typeof rawProps.autoCancel === 'boolean') props.autoCancel = rawProps.autoCancel;
      if (typeof rawProps.alignment === 'string') props.dialogAlignment = rawProps.alignment;
      if (typeof rawProps.cornerRadius === 'number') props.cornerRadius = rawProps.cornerRadius;
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (typeof rawProps.width === 'number') props.dialogWidthNum = rawProps.width;
      else if (typeof rawProps.width === 'string') props.dialogWidthStr = rawProps.width;
      if (typeof rawProps.onDismiss === 'function') {
        props.hasOnDismiss = true;
        const cb = rawProps.onDismiss as () => void;
        nodeHandlers.onDismiss = () => cb();
      }
      const dialogBody = (rawProps.content ?? rawProps.children) as ReactNode;
      if (dialogBody != null) {
        extraChildren = collectChildren(dialogBody, `${pathId}/dialog`, ctx);
      }
      break;
    }

    case 'Toast': {
      props.toastTrigger = typeof rawProps.trigger === 'number' ? rawProps.trigger : 0;
      props.message = typeof rawProps.message === 'string' ? rawProps.message : '';
      if (typeof rawProps.duration === 'number') props.duration = rawProps.duration;
      if (typeof rawProps.bottom === 'number') props.toastBottom = rawProps.bottom;
      if (typeof rawProps.showMode === 'string') props.toastShowMode = rawProps.showMode;
      if (rawProps.backgroundColor != null) {
        props.backgroundColor = toArgbHex(rawProps.backgroundColor as ColorValue);
      }
      if (rawProps.textColor != null) {
        props.toastTextColor = toArgbHex(rawProps.textColor as ColorValue);
      }
      break;
    }

    default:
      children = collectChildren(rawProps.children as ReactNode, pathId, ctx);
      break;
  }

  if (Object.keys(nodeHandlers).length > 0) {
    ctx.handlers.set(pathId, nodeHandlers);
  }

  const node: SerializedArkNode = {
    id: pathId,
    type: arkType,
    props,
    modifiers,
    children,
  };
  if (extraChildren !== undefined) node.extraChildren = extraChildren;
  if (headerNode !== undefined) node.headerNode = headerNode;
  if (footerNode !== undefined) node.footerNode = footerNode;
  return node;
}

function collectChildren(
  input: ReactNode,
  parentPath: string,
  ctx: CollectContext
): SerializedArkNode[] {
  const result: SerializedArkNode[] = [];
  let index = 0;

  const visit = (item: ReactNode, prefix: string): void => {
    if (item == null || typeof item === 'boolean') return;
    if (typeof item === 'string' || typeof item === 'number') {
      const id = `${prefix}/t_${index++}`;
      const textProps: Record<string, unknown> = { text: String(item) };
      const themeColor = ctx.theme?.contentColor as ColorValue | undefined;
      if (themeColor != null) {
        const hex = toArgbHex(themeColor);
        if (hex) textProps.fontColor = hex;
      }
      result.push({
        id,
        type: 'Text',
        props: textProps,
        modifiers: [],
        children: [],
      });
      return;
    }
    if (Array.isArray(item)) {
      for (const child of item) {
        visit(child, prefix);
      }
      return;
    }
    if (isValidElement(item)) {
      if (item.type === Fragment) {
        const fragProps = item.props as { children?: ReactNode };
        const nextPrefix = item.key != null ? `${prefix}/fk_${String(item.key)}` : prefix;
        Children.forEach(fragProps.children, (child) => visit(child, nextPrefix));
        return;
      }
      const keySegment = item.key != null ? `k_${String(item.key)}` : `i_${index}`;
      index += 1;
      const node = serializeElement(item, `${prefix}/${keySegment}`, ctx);
      if (node) {
        result.push(node);
      }
    }
  };

  visit(input, parentPath);
  return result;
}

export function Host({
  colorScheme,
  layoutDirection,
  matchContents = false,
  onLayoutContent,
  style,
  testID,
  hostTheme,
  children,
  accessible,
  accessibilityLabel,
  pointerEvents,
  onLayout,
}: HostProps) {
  const systemScheme = useColorScheme();
  const effectiveScheme = colorScheme ?? (systemScheme === 'dark' ? 'dark' : 'light');
  const effectiveDir = layoutDirection ?? (I18nManager?.isRTL ? 'rtl' : 'ltr');
  const flatStyle = (style ? StyleSheet.flatten(style) : undefined) as ViewStyle | undefined;
  const rawMatchVertical =
    typeof matchContents === 'object' ? Boolean(matchContents.vertical) : Boolean(matchContents);
  const rawMatchHorizontal =
    typeof matchContents === 'object' ? Boolean(matchContents.horizontal) : Boolean(matchContents);
  const matchVertical = rawMatchVertical && flatStyle?.height == null;
  const matchHorizontal = rawMatchHorizontal && flatStyle?.width == null;

  const numOrZero = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const padAll = numOrZero(flatStyle?.padding);
  const padV =
    (flatStyle?.paddingTop != null
      ? numOrZero(flatStyle.paddingTop)
      : flatStyle?.paddingVertical != null
        ? numOrZero(flatStyle.paddingVertical)
        : padAll) +
    (flatStyle?.paddingBottom != null
      ? numOrZero(flatStyle.paddingBottom)
      : flatStyle?.paddingVertical != null
        ? numOrZero(flatStyle.paddingVertical)
        : padAll) +
    numOrZero(flatStyle?.borderTopWidth ?? flatStyle?.borderWidth) +
    numOrZero(flatStyle?.borderBottomWidth ?? flatStyle?.borderWidth);
  const padH =
    (flatStyle?.paddingLeft != null
      ? numOrZero(flatStyle.paddingLeft)
      : flatStyle?.paddingStart != null
        ? numOrZero(flatStyle.paddingStart)
        : flatStyle?.paddingHorizontal != null
          ? numOrZero(flatStyle.paddingHorizontal)
          : padAll) +
    (flatStyle?.paddingRight != null
      ? numOrZero(flatStyle.paddingRight)
      : flatStyle?.paddingEnd != null
        ? numOrZero(flatStyle.paddingEnd)
        : flatStyle?.paddingHorizontal != null
          ? numOrZero(flatStyle.paddingHorizontal)
          : padAll) +
    numOrZero(flatStyle?.borderLeftWidth ?? flatStyle?.borderStartWidth ?? flatStyle?.borderWidth) +
    numOrZero(flatStyle?.borderRightWidth ?? flatStyle?.borderEndWidth ?? flatStyle?.borderWidth);

  const hostPrefixRef = useRef('');
  if (!hostPrefixRef.current) {
    hostPrefixRef.current = `arkhost_${++hostIdCounter}`;
  }

  const [measured, setMeasured] = useState<{ width?: number; height?: number }>({});
  const [slotMeasurements, setSlotMeasurements] = useState<
    Record<string, { width: number; height: number }>
  >({});
  const [slotWidths, setSlotWidths] = useState<Record<string, number>>({});
  const [slotOffsets, setSlotOffsets] = useState<Record<string, { x: number; y: number }>>({});
  const [refreshingMap, setRefreshingMap] = useState<Record<string, boolean>>({});
  const [refreshGenMap, setRefreshGenMap] = useState<Record<string, number>>({});
  const [uncontrolledTexts, setUncontrolledTexts] = useState<Record<string, string>>({});
  const [commandJson, setCommandJson] = useState('');
  const commandSeqRef = useRef(0);
  const commandQueueRef = useRef<Array<Record<string, unknown>>>([]);
  const focusMapRef = useRef<Map<string, boolean>>(new Map());
  const handlersRef = useRef<Map<string, NodeHandlers>>(new Map());
  const pendingDisappearRef = useRef<Map<string, (value: unknown) => void>>(new Map());
  const assignedRefsRef = useRef<
    Map<Ref<unknown>, { nodeId: string; type: string; handle: unknown }>
  >(new Map());

  const dispatchCommand = useCallback(
    (nodeId: string, method: string, payload?: Record<string, unknown>) => {
      commandSeqRef.current += 1;
      const cmd: Record<string, unknown> = {
        seq: commandSeqRef.current,
        nodeId,
        method,
        ...(payload ?? {}),
      };
      // Keep a short sliding window so rapid back-to-back calls batched by React all execute in order.
      const queue = commandQueueRef.current;
      queue.push(cmd);
      if (queue.length > 16) {
        queue.splice(0, queue.length - 16);
      }
      setCommandJson(JSON.stringify(queue));
    },
    []
  );

  const triggerRefresh = useCallback((nodeId: string, fn: () => void | Promise<void>) => {
    setRefreshingMap((prev) => ({ ...prev, [nodeId]: true }));
    void (async () => {
      try {
        await fn();
      } catch {
        // Prevent unhandled rejection while still ending refresh spinner cleanly.
      } finally {
        setRefreshingMap((prev) => ({ ...prev, [nodeId]: false }));
        setRefreshGenMap((prev) => ({ ...prev, [nodeId]: (prev[nodeId] ?? 0) + 1 }));
      }
    })();
  }, []);

  const setUncontrolledText = useCallback((nodeId: string, text: string) => {
    setUncontrolledTexts((prev) => (prev[nodeId] === text ? prev : { ...prev, [nodeId]: text }));
  }, []);

  const collectCtx: CollectContext = {
    hostPrefix: hostPrefixRef.current,
    handlers: new Map<string, NodeHandlers>(),
    slots: [],
    refs: [],
    slotMeasurements,
    theme: hostTheme,
    isDark: effectiveScheme === 'dark',
    matchVertical,
    matchHorizontal,
    refreshingMap,
    refreshGenMap,
    triggerRefresh,
    uncontrolledTexts,
    setUncontrolledText,
  };

  const rootChildren = collectChildren(children, 'root', collectCtx);
  const rootTree: SerializedArkNode =
    rootChildren.length === 1 && !matchVertical && !matchHorizontal
      ? rootChildren[0]!
      : {
          id: 'root',
          type: 'HostRoot',
          props: {},
          modifiers: matchHorizontal ? [] : [{ type: 'width', widthStr: '100%' }],
          children: rootChildren,
        };
  for (const [prevId, prevHandlers] of handlersRef.current) {
    const disappearCb = prevHandlers['modifier:onDisappear'];
    if (!collectCtx.handlers.has(prevId) && disappearCb) {
      pendingDisappearRef.current.set(prevId, disappearCb);
      if (pendingDisappearRef.current.size > 64) {
        const firstKey = pendingDisappearRef.current.keys().next().value;
        if (firstKey !== undefined) pendingDisappearRef.current.delete(firstKey);
      }
    }
  }
  for (const activeId of collectCtx.handlers.keys()) {
    pendingDisappearRef.current.delete(activeId);
  }
  handlersRef.current = collectCtx.handlers;

  const createRefHandle = useCallback(
    (nodeId: string, type: string): unknown => {
      if (type === 'TextInput' || type === 'TextArea' || type === 'Search') {
        const handle: TextInputRef & TextAreaRef & SearchRef = {
          focus: () => {
            dispatchCommand(nodeId, 'focus');
            return Promise.resolve();
          },
          blur: () => {
            dispatchCommand(nodeId, 'blur');
            return Promise.resolve();
          },
          clear: () => {
            handlersRef.current.get(nodeId)?.onChange?.('');
            dispatchCommand(nodeId, 'clear');
          },
          caretPosition: (position: number) =>
            dispatchCommand(nodeId, 'caretPosition', { position }),
          setSelection: (start: number, end: number) => {
            dispatchCommand(nodeId, 'setSelection', { start, end });
            return Promise.resolve();
          },
          isFocused: () => focusMapRef.current.get(nodeId) === true,
        };
        return handle;
      }
      if (type === 'List') {
        const handle: ListRef = {
          scrollTo: (opts) => dispatchCommand(nodeId, 'scrollTo', opts),
          scrollBy: (opts) => dispatchCommand(nodeId, 'scrollBy', opts),
          scrollEdge: (edge) => dispatchCommand(nodeId, 'scrollEdge', { edge }),
          scrollToIndex: (opts) => dispatchCommand(nodeId, 'scrollToIndex', opts),
        };
        return handle;
      }
      if (type === 'Scroll' || type === 'Grid') {
        const handle: ScrollRef = {
          scrollTo: (opts) => dispatchCommand(nodeId, 'scrollTo', opts),
          scrollBy: (opts) => dispatchCommand(nodeId, 'scrollBy', opts),
          scrollEdge: (edge) => dispatchCommand(nodeId, 'scrollEdge', { edge }),
        };
        return handle;
      }
      if (type === 'Tabs') {
        const handle: TabsRef = {
          changeIndex: (index: number) => dispatchCommand(nodeId, 'changeIndex', { index }),
        };
        return handle;
      }
      if (type === 'Swiper') {
        const handle: SwiperRef = {
          changeIndex: (index: number, animated?: boolean) =>
            dispatchCommand(nodeId, 'changeIndex', { index, animated }),
          showNext: () => dispatchCommand(nodeId, 'showNext'),
          showPrevious: () => dispatchCommand(nodeId, 'showPrevious'),
        };
        return handle;
      }
      return null;
    },
    [dispatchCommand]
  );

  // Sync Refs synchronously in layout phase and memoize handles so callback refs never loop.
  const currentRefs = collectCtx.refs;
  useLayoutEffect(() => {
    const prevMap = assignedRefsRef.current;
    const nextRefs = new Set(currentRefs.map((r) => r.ref));
    for (const [prevRef] of prevMap) {
      if (!nextRefs.has(prevRef)) {
        assignRef(prevRef, null);
        prevMap.delete(prevRef);
      }
    }
    for (const reg of currentRefs) {
      const existing = prevMap.get(reg.ref);
      if (existing && existing.nodeId === reg.nodeId && existing.type === reg.type) {
        continue;
      }
      const handle = createRefHandle(reg.nodeId, reg.type);
      prevMap.set(reg.ref, { nodeId: reg.nodeId, type: reg.type, handle });
      assignRef(reg.ref, handle);
    }
  });

  useEffect(() => {
    return () => {
      for (const [prevRef] of assignedRefsRef.current) {
        assignRef(prevRef, null);
      }
      assignedRefsRef.current.clear();
      pendingDisappearRef.current.clear();
    };
  }, []);

  // Prune unmounted slot measurement caches so dynamic slot trees do not leak memory.
  const activeSlotKey = collectCtx.slots.map((s) => s.slotId).join('|');
  useEffect(() => {
    const activeSlotIds = new Set(activeSlotKey ? activeSlotKey.split('|') : []);
    setSlotMeasurements((prev) => {
      let dirty = false;
      for (const k of Object.keys(prev)) {
        if (!activeSlotIds.has(k)) {
          dirty = true;
          break;
        }
      }
      if (!dirty) return prev;
      const next: Record<string, { width: number; height: number }> = {};
      for (const k of Object.keys(prev)) {
        if (activeSlotIds.has(k)) next[k] = prev[k]!;
      }
      return next;
    });
  }, [activeSlotKey]);

  const treeJson = JSON.stringify(rootTree);

  const handleArkEvent = useCallback(
    ({ nativeEvent }: { nativeEvent: { nodeId?: string; event?: string; value?: unknown } }) => {
      const nodeId = nativeEvent?.nodeId;
      const eventName = nativeEvent?.event;
      if (!nodeId || !eventName) return;
      if (eventName === 'onFocus') {
        focusMapRef.current.set(nodeId, true);
      } else if (eventName === 'onBlur') {
        focusMapRef.current.set(nodeId, false);
      } else if (eventName === 'onSlotWidth') {
        const w = typeof nativeEvent.value === 'number' ? Math.floor(nativeEvent.value) : 0;
        if (w > 0) {
          setSlotWidths((prev) => (prev[nodeId] === w ? prev : { ...prev, [nodeId]: w }));
        }
        return;
      } else if (eventName === 'onSlotFrame') {
        const frame = nativeEvent.value as
          | { width?: number; offsetX?: number; offsetY?: number; hasWidth?: boolean }
          | undefined;
        if (frame && frame.hasWidth && typeof frame.width === 'number') {
          const w = Math.floor(frame.width);
          if (w > 0) {
            setSlotWidths((prev) => (prev[nodeId] === w ? prev : { ...prev, [nodeId]: w }));
          }
        }
        if (
          frame &&
          typeof frame.offsetX === 'number' &&
          Number.isFinite(frame.offsetX) &&
          typeof frame.offsetY === 'number' &&
          Number.isFinite(frame.offsetY)
        ) {
          const nextX = frame.offsetX;
          const nextY = frame.offsetY;
          setSlotOffsets((prev) => {
            const cur = prev[nodeId];
            if (cur && Math.abs(cur.x - nextX) < 0.5 && Math.abs(cur.y - nextY) < 0.5) {
              return prev;
            }
            return { ...prev, [nodeId]: { x: nextX, y: nextY } };
          });
        }
        return;
      }
      const activeHandler = handlersRef.current.get(nodeId)?.[eventName];
      if (activeHandler) {
        activeHandler(nativeEvent.value);
      } else if (eventName === 'modifier:onDisappear') {
        const deferred = pendingDisappearRef.current.get(nodeId);
        if (deferred) {
          pendingDisappearRef.current.delete(nodeId);
          deferred(nativeEvent.value);
        }
      }
    },
    []
  );

  const handleLayoutContent = useCallback(
    ({ nativeEvent }: { nativeEvent: { width?: number; height?: number } }) => {
      const width = typeof nativeEvent?.width === 'number' ? nativeEvent.width : 0;
      const height = typeof nativeEvent?.height === 'number' ? nativeEvent.height : 0;
      onLayoutContent?.({ width, height });
      if (matchVertical || matchHorizontal) {
        setMeasured((prev) => {
          const nextW = matchHorizontal ? Math.ceil(width) : prev.width;
          const nextH = matchVertical ? Math.ceil(height) : prev.height;
          if (prev.width === nextW && prev.height === nextH) return prev;
          return { width: nextW, height: nextH };
        });
      }
    },
    [matchHorizontal, matchVertical, onLayoutContent]
  );

  const Surface = collectCtx.slots.length > 0 ? getExpoSurface() : null;

  const hostDynamicStyle: ViewStyle = {};
  if (matchVertical) {
    hostDynamicStyle.height = (measured.height ?? 1) + padV;
  }
  if (matchHorizontal) {
    hostDynamicStyle.width = (measured.width ?? 1) + padH;
    hostDynamicStyle.alignSelf = 'flex-start';
  }

  return (
    <View
      testID={testID}
      accessible={accessible}
      accessibilityLabel={accessibilityLabel}
      pointerEvents={pointerEvents}
      onLayout={onLayout}
      style={[styles.container, hostDynamicStyle, style]}>
      {Surface &&
        collectCtx.slots.map((slot) => (
          <View
            key={slot.slotId}
            collapsable={false}
            pointerEvents="box-none"
            style={[
              styles.slotPositioner,
              slotOffsets[slot.nodeId]
                ? { left: slotOffsets[slot.nodeId]!.x, top: slotOffsets[slot.nodeId]!.y }
                : undefined,
            ]}>
            <Surface
              nativeID={slot.slotId}
              expoName="ExpoUI_Control"
              expoViewId=""
              expoProps={{ kind: 'slot' }}
              pointerEvents="none"
              style={[
                styles.slotPortal,
                slot.matchContentsHorizontal
                  ? slotMeasurements[slot.slotId]
                    ? {
                        width: slotMeasurements[slot.slotId]!.width,
                        height: slotMeasurements[slot.slotId]!.height,
                      }
                    : styles.slotMeasureAuto
                  : slotWidths[slot.nodeId]
                    ? {
                        width: slotWidths[slot.nodeId],
                        height: slotMeasurements[slot.slotId]?.height,
                      }
                    : slotMeasurements[slot.slotId]
                      ? {
                          width: slotMeasurements[slot.slotId]!.width,
                          height: slotMeasurements[slot.slotId]!.height,
                        }
                      : styles.slotMeasureFrame,
              ]}>
              <View
                style={[slot.matchContentsHorizontal ? styles.slotShrinkWrap : undefined, slot.style]}
                onLayout={(e) => {
                  slot.onLayout?.(e);
                  const { width, height } = e.nativeEvent.layout;
                  const w = Math.ceil(width);
                  const h = Math.ceil(height);
                  setSlotMeasurements((prev) => {
                    const cur = prev[slot.slotId];
                    if (cur && Math.abs(cur.width - w) < 1 && Math.abs(cur.height - h) < 1) {
                      return prev;
                    }
                    return { ...prev, [slot.slotId]: { width: Math.max(0, w), height: Math.max(0, h) } };
                  });
                }}>
                {slot.content}
              </View>
            </Surface>
          </View>
        ))}
      <ArkHostNative
        treeJson={treeJson}
        colorScheme={effectiveScheme}
        layoutDirection={effectiveDir}
        matchContentsVertical={matchVertical}
        matchContentsHorizontal={matchHorizontal}
        commandJson={commandJson}
        onArkEvent={handleArkEvent}
        onLayoutContent={handleLayoutContent}
        style={styles.nativeFill}
      />
    </View>
  );
}

export function defineArkComponent<P extends object>(arkType: string): ArkComponentType<P> {
  const Component = ((props: P) => {
    // Only executes when rendered standalone outside <Host>; wrap in a vertically auto-sized <Host>.
    return createElement(Host, { matchContents: { vertical: true } }, createElement(Component, props));
  }) as ArkComponentType<P>;
  Component.$$arkType = arkType;
  Component.displayName = `ArkUI.${arkType}`;
  return Component;
}

export const ArkThemeScope = defineArkComponent<{
  theme: Record<string, unknown>;
  children?: ReactNode;
}>('__ArkThemeScope');

export function defineArkComposite<P extends object>(
  displayName: string,
  expand: (props: P, ctx: ArkExpandContext) => ReactNode,
  standaloneHostProps?: Partial<HostProps>
): ArkCompositeType<P> {
  const Component = ((props: P) => {
    // Only executes when rendered standalone outside <Host>; wrap in an auto-sized <Host>.
    return createElement(
      Host,
      { matchContents: { vertical: true }, ...(standaloneHostProps ?? {}) },
      createElement(Component, props)
    );
  }) as ArkCompositeType<P>;
  Component.$$arkExpand = expand;
  Component.displayName = displayName;
  return Component;
}

export async function showToast(options: ShowToastOptions): Promise<boolean> {
  const mod = requireNativeModule<{ showToast: (opts: Record<string, unknown>) => Promise<boolean> }>(
    'ExpoUI'
  );
  const payload: Record<string, unknown> = {
    message: options.message,
  };
  if (typeof options.duration === 'number') payload.duration = options.duration;
  if (options.bottom !== undefined) payload.bottom = options.bottom;
  if (options.showMode !== undefined) payload.showMode = options.showMode;
  if (options.backgroundColor != null) {
    payload.backgroundColor = toArgbHex(options.backgroundColor);
  }
  if (options.textColor != null) {
    payload.textColor = toArgbHex(options.textColor);
  }
  if (options.alignment !== undefined) payload.alignment = options.alignment;
  return mod.showToast(payload);
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
  },
  nativeFill: {
    width: '100%',
    height: '100%',
  },
  slotPositioner: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
  },
  slotPortal: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  slotMeasureFrame: {
    width: '100%',
  },
  slotMeasureAuto: {
    alignSelf: 'flex-start',
  },
  slotShrinkWrap: {
    alignSelf: 'flex-start',
  },
});
