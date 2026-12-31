import {
  ComponentContent,
  display,
  LengthMetrics,
  promptAction,
  SymbolGlyphModifier
} from '@kit.ArkUI';
import {
  ArkDividerSpec,
  ArkGaugeStop,
  ArkHostBridge,
  ArkMenuItemNode,
  ArkModifierEntry,
  ArkNode,
  ArkScrollIndexPayload,
  ArkScrollPayload,
  ArkSlotFramePayload,
  parseAlignment,
  parseEdgeEffect,
  parseFlexAlign,
  parseFontWeight,
  parseHorizontalAlign,
  parseItemAlign,
  parsePlacement,
  parseScrollBarState,
  parseVerticalAlign
} from './ArkTypes';
import {
  ArkButtonModifier,
  ArkNodeModifier,
  applyArkCommonModifiers,
  extractArkAnimation,
  extractArkVisibility,
  hasModifier,
  modifiersSignature
} from './ArkModifiers';
import {
  ArkDividerNode,
  ArkImageNode,
  ArkSymbolGlyphNode,
  ArkTextNode,
  resolveSymbolResource
} from './components/ArkDisplay';
import {
  ArkCheckboxNode,
  ArkSegmentButtonNode,
  ArkSelectNode,
  ArkSliderNode,
  ArkToggleLeafNode
} from './components/ArkButtons';
import { ArkSearchNode, ArkTextInputNode } from './components/ArkInputs';
import { ArkLoadingProgressNode, ArkProgressNode } from './components/ArkFeedback';
import { ArkDataPanelNode, ArkMarqueeNode, ArkQRCodeNode } from './components/ArkDataViz';
import {
  ArkCheckboxGroupNode,
  ArkChipGroupNode,
  ArkChipNode,
  ArkRadioNode,
  ArkRatingNode,
  ArkTextAreaNode
} from './components/ArkFormControls';
import {
  ArkCalendarPickerNode,
  ArkDatePickerNode,
  ArkTextPickerNode,
  ArkTimePickerNode
} from './components/ArkPickers';
import {
  ArkActionSheetNode,
  ArkAlertDialogNode,
  ArkToastNode
} from './components/ArkDialogs';

interface ListDividerStyle {
  strokeWidth: Length;
  color?: ResourceColor;
  startMargin?: Length;
  endMargin?: Length;
}

function getLayoutWeight(modifiers: ArkModifierEntry[]): number | undefined {
  for (let i = modifiers.length - 1; i >= 0; i--) {
    const mod = modifiers[i];
    if (mod.type === 'layoutWeight' && mod.numVal !== undefined) {
      return mod.numVal;
    }
  }
  return undefined;
}

function getAlignSelf(modifiers: ArkModifierEntry[]): string {
  for (let i = modifiers.length - 1; i >= 0; i--) {
    const mod = modifiers[i];
    if (mod.type === 'alignSelf' && mod.strVal !== undefined) {
      return mod.strVal;
    }
  }
  return '';
}

function getZIndex(modifiers: ArkModifierEntry[]): number | undefined {
  for (let i = modifiers.length - 1; i >= 0; i--) {
    const mod = modifiers[i];
    if (mod.type === 'zIndex' && mod.numVal !== undefined) {
      return mod.numVal;
    }
  }
  return undefined;
}

function childForEachKey(child: ArkNode): string {
  const lw = getLayoutWeight(child.modifiers);
  const as = getAlignSelf(child.modifiers);
  const zi = getZIndex(child.modifiers);
  const vis = extractArkVisibility(child.modifiers);
  let key = child.type + ':' + child.id;
  if (lw !== undefined) {
    key += ':lw' + String(lw);
  }
  if (as.length > 0) {
    key += ':as' + as;
  }
  if (zi !== undefined) {
    key += ':zi' + String(zi);
  }
  if (vis !== undefined) {
    key += ':v' + String(vis);
  }
  if (child.type === 'Blank') {
    key += ':' + (child.props.color !== undefined ? child.props.color : '') +
      ':' + (child.props.minStr !== undefined ? child.props.minStr : String(child.props.minNum ?? 0)) +
      ':' + modifiersSignature(child.modifiers);
  }
  return key;
}

function listChildKey(child: ArkNode): string {
  if (child.type === 'ListItem') {
    return 'LI:' + child.id + ':' + (child.props.selected === true ? '1' : '0') +
      ':' + (child.props.selectable === false ? '0' : '1') +
      ':' + (child.props.hasOnSelect === true ? '1' : '0') +
      ':' + modifiersSignature(child.modifiers);
  }
  if (child.type === 'ListItemGroup') {
    let childIds = '';
    for (let i = 0; i < child.children.length; i++) {
      childIds += ',' + listChildKey(child.children[i]);
    }
    const divSig = child.props.divider !== undefined ? JSON.stringify(child.props.divider) : '';
    return 'LIG:' + child.id + ':' + String(child.props.space ?? 0) +
      ':' + (child.headerNode !== undefined ? child.headerNode.id : '') +
      ':' + (child.footerNode !== undefined ? child.footerNode.id : '') +
      ':' + divSig + ':' + modifiersSignature(child.modifiers) + ':' + childIds;
  }
  return childForEachKey(child);
}

function buildListDivider(spec?: ArkDividerSpec): ListDividerStyle | null {
  if (spec === undefined) {
    return null;
  }
  const style: ListDividerStyle = {
    strokeWidth: spec.strokeWidth !== undefined ? spec.strokeWidth : 1
  };
  if (spec.color !== undefined) style.color = spec.color;
  if (spec.startMargin !== undefined) style.startMargin = spec.startMargin;
  if (spec.endMargin !== undefined) style.endMargin = spec.endMargin;
  return style;
}

function resolveStickyStyle(value?: string): StickyStyle {
  if (value === 'header') return StickyStyle.Header;
  if (value === 'footer') return StickyStyle.Footer;
  if (value === 'both') return StickyStyle.Header | StickyStyle.Footer;
  return StickyStyle.None;
}

function resolveScrollDirection(value?: string): ScrollDirection {
  if (value === 'horizontal') return ScrollDirection.Horizontal;
  if (value === 'none') return ScrollDirection.None;
  return ScrollDirection.Vertical;
}

function resolveNestedScroll(value?: string, insideRefresh: boolean = false): NestedScrollOptions {
  let forward = NestedScrollMode.SELF_ONLY;
  let backward = NestedScrollMode.SELF_ONLY;
  if (value === 'selfFirst') {
    forward = NestedScrollMode.SELF_FIRST;
    backward = NestedScrollMode.SELF_FIRST;
  } else if (value === 'parentFirst') {
    forward = NestedScrollMode.PARENT_FIRST;
    backward = NestedScrollMode.PARENT_FIRST;
  } else if (value === 'parallel') {
    forward = NestedScrollMode.PARALLEL;
    backward = NestedScrollMode.PARALLEL;
  }
  // Keep pull-down gestures bound to the enclosing Refresh container instead of
  // chaining backward overscroll out to an outer RN ScrollView.
  if (insideRefresh) {
    backward = NestedScrollMode.SELF_ONLY;
  }
  const opts: NestedScrollOptions = {
    scrollForward: forward,
    scrollBackward: backward
  };
  return opts;
}

function resolveButtonType(value?: string): ButtonType {
  if (value === 'normal') return ButtonType.Normal;
  if (value === 'circle') return ButtonType.Circle;
  return ButtonType.Capsule;
}

function resolveButtonStyle(value?: string): ButtonStyleMode {
  if (value === 'normal') return ButtonStyleMode.NORMAL;
  if (value === 'textual') return ButtonStyleMode.TEXTUAL;
  return ButtonStyleMode.EMPHASIZED;
}

function resolveButtonRole(value?: string): ButtonRole {
  if (value === 'error') return ButtonRole.ERROR;
  return ButtonRole.NORMAL;
}

function resolveEdgeName(edge: Edge): string {
  if (edge === Edge.Top) return 'top';
  if (edge === Edge.Bottom) return 'bottom';
  if (edge === Edge.Start) return 'start';
  return 'end';
}

function emitButtonClicks(node: ArkNode, host: ArkHostBridge): void {
  if (node.props.hasOnClick === true) {
    host.emit(node.id, 'onClick', true);
  }
  if (hasModifier(node.modifiers, 'onClick')) {
    host.emit(node.id, 'modifier:onClick', true);
  }
}

function resolveFlexDirection(value?: string): FlexDirection {
  if (value === 'rowReverse') return FlexDirection.RowReverse;
  if (value === 'column') return FlexDirection.Column;
  if (value === 'columnReverse') return FlexDirection.ColumnReverse;
  return FlexDirection.Row;
}

function resolveFlexWrap(value?: string): FlexWrap {
  if (value === 'wrap') return FlexWrap.Wrap;
  if (value === 'wrapReverse') return FlexWrap.WrapReverse;
  return FlexWrap.NoWrap;
}

function buildFlexOptions(node: ArkNode): FlexOptions {
  const opts: FlexOptions = {
    direction: resolveFlexDirection(node.props.flexDirection),
    wrap: resolveFlexWrap(node.props.flexWrap),
    justifyContent: parseFlexAlign(node.props.justifyContent),
    alignItems: parseItemAlign(node.props.alignItems),
    alignContent: parseFlexAlign(node.props.alignContentFlex)
  };
  if (node.props.mainSpace !== undefined || node.props.crossSpace !== undefined) {
    const spaceOpts: FlexSpaceOptions = {};
    if (node.props.mainSpace !== undefined) {
      spaceOpts.main = LengthMetrics.vp(node.props.mainSpace);
    }
    if (node.props.crossSpace !== undefined) {
      spaceOpts.cross = LengthMetrics.vp(node.props.crossSpace);
    }
    opts.space = spaceOpts;
  }
  return opts;
}

function resolveBadgePosition(value?: string): BadgePosition {
  if (value === 'right') return BadgePosition.Right;
  if (value === 'left') return BadgePosition.Left;
  return BadgePosition.RightTop;
}

function buildBadgeStyle(node: ArkNode): BadgeStyle {
  const style: BadgeStyle = {};
  if (node.props.badgeTextColor !== undefined) style.color = node.props.badgeTextColor;
  if (node.props.badgeFontSize !== undefined) style.fontSize = node.props.badgeFontSize;
  if (node.props.badgeSize !== undefined) style.badgeSize = node.props.badgeSize;
  if (node.props.badgeColor !== undefined) style.badgeColor = node.props.badgeColor;
  return style;
}

function buildGaugeStops(stops: ArkGaugeStop[]): Array<[ResourceColor, number]> {
  const out: Array<[ResourceColor, number]> = [];
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    out.push([s.color, s.weight]);
  }
  return out;
}

function resolveRefreshStateName(state: RefreshStatus): string {
  if (state === RefreshStatus.Drag) return 'drag';
  if (state === RefreshStatus.OverDrag) return 'overDrag';
  if (state === RefreshStatus.Refresh) return 'refresh';
  if (state === RefreshStatus.Done) return 'done';
  return 'inactive';
}

function resolveCustomDialogAlignment(value?: string): DialogAlignment {
  if (value === 'top') return DialogAlignment.Top;
  if (value === 'bottom') return DialogAlignment.Bottom;
  if (value === 'center') return DialogAlignment.Center;
  return DialogAlignment.Default;
}

function gridChildKey(child: ArkNode): string {
  return (
    'GI:' +
    child.id +
    ':' +
    String(child.props.rowStart ?? '') +
    ':' +
    String(child.props.rowEnd ?? '') +
    ':' +
    String(child.props.columnStart ?? '') +
    ':' +
    String(child.props.columnEnd ?? '') +
    ':' +
    (child.props.selected === true ? '1' : '0') +
    ':' +
    (child.props.selectable === false ? '0' : '1') +
    ':' +
    modifiersSignature(child.modifiers)
  );
}

function tabChildKey(child: ArkNode): string {
  return (
    'TC:' +
    child.id +
    ':' +
    (child.props.tabTitle !== undefined ? child.props.tabTitle : '') +
    ':' +
    (child.headerNode !== undefined ? child.headerNode.id : '') +
    ':' +
    modifiersSignature(child.modifiers)
  );
}

function flexLayoutKey(node: ArkNode): string {
  return (
    (node.props.flexDirection ?? 'row') +
    ':' +
    (node.props.flexWrap ?? 'noWrap') +
    ':' +
    (node.props.justifyContent ?? 'start') +
    ':' +
    (node.props.alignItems ?? 'auto') +
    ':' +
    (node.props.alignContentFlex ?? 'start') +
    ':' +
    String(node.props.mainSpace ?? '') +
    ':' +
    String(node.props.crossSpace ?? '')
  );
}

function gridLayoutKey(node: ArkNode): string {
  let key = (node.props.columnsTemplate ?? '') + '|' + (node.props.rowsTemplate ?? '');
  for (let i = 0; i < node.children.length; i++) {
    const ch = node.children[i];
    if (
      ch.props.columnStart !== undefined ||
      ch.props.columnEnd !== undefined ||
      ch.props.rowStart !== undefined ||
      ch.props.rowEnd !== undefined
    ) {
      key +=
        '|' +
        String(i) +
        ':' +
        String(ch.props.rowStart ?? '') +
        '-' +
        String(ch.props.rowEnd ?? '') +
        ':' +
        String(ch.props.columnStart ?? '') +
        '-' +
        String(ch.props.columnEnd ?? '');
    }
  }
  return key;
}

function buildGridLayoutOptions(node: ArkNode): GridLayoutOptions | undefined {
  const hasCols = node.props.columnsTemplate !== undefined && node.props.columnsTemplate.length > 0;
  const hasRows = node.props.rowsTemplate !== undefined && node.props.rowsTemplate.length > 0;
  if (hasCols === hasRows) {
    return undefined;
  }
  const irregularIndexes: number[] = [];
  const spanMap: Map<number, [number, number]> = new Map<number, [number, number]>();
  for (let i = 0; i < node.children.length; i++) {
    const ch = node.children[i];
    const rowSpan =
      ch.props.rowStart !== undefined && ch.props.rowEnd !== undefined
        ? Math.max(1, ch.props.rowEnd - ch.props.rowStart + 1)
        : 1;
    const colSpan =
      ch.props.columnStart !== undefined && ch.props.columnEnd !== undefined
        ? Math.max(1, ch.props.columnEnd - ch.props.columnStart + 1)
        : 1;
    if (rowSpan > 1 || colSpan > 1) {
      irregularIndexes.push(i);
      spanMap.set(i, [rowSpan, colSpan]);
    }
  }
  if (irregularIndexes.length === 0) {
    return undefined;
  }
  const opts: GridLayoutOptions = {
    regularSize: [1, 1],
    irregularIndexes: irregularIndexes,
    onGetIrregularSizeByIndex: (index: number): [number, number] => {
      const span = spanMap.get(index);
      return span !== undefined ? span : [1, 1];
    }
  };
  return opts;
}

class ArkGridModifier implements AttributeModifier<GridAttribute> {
  private readonly node: ArkNode;
  private readonly emit: (nodeId: string, event: string, value: Object) => void;
  private readonly isRtl: boolean;

  constructor(
    node: ArkNode,
    emit: (nodeId: string, event: string, value: Object) => void,
    isRtl: boolean = false
  ) {
    this.node = node;
    this.emit = emit;
    this.isRtl = isRtl;
  }

  public applyNormalAttribute(instance: GridAttribute): void {
    if (this.node.props.columnsTemplate !== undefined && this.node.props.columnsTemplate.length > 0) {
      instance.columnsTemplate(this.node.props.columnsTemplate);
    }
    if (this.node.props.rowsTemplate !== undefined && this.node.props.rowsTemplate.length > 0) {
      instance.rowsTemplate(this.node.props.rowsTemplate);
    }
    instance.columnsGap(this.node.props.columnsGap !== undefined ? this.node.props.columnsGap : 0);
    instance.rowsGap(this.node.props.rowsGap !== undefined ? this.node.props.rowsGap : 0);
    instance.scrollBar(parseScrollBarState(this.node.props.scrollBar));
    instance.edgeEffect(parseEdgeEffect(this.node.props.edgeEffect));
    instance.nestedScroll(
      resolveNestedScroll(this.node.props.nestedScroll, this.node.props.insideRefresh === true)
    );
    applyArkCommonModifiers<GridAttribute>(
      instance,
      this.node.modifiers,
      this.node.id,
      this.emit,
      true,
      true,
      this.isRtl
    );
  }
}

class ArkGridItemModifier implements AttributeModifier<GridItemAttribute> {
  private readonly node: ArkNode;
  private readonly emit: (nodeId: string, event: string, value: Object) => void;
  private readonly applySpans: boolean;
  private readonly isRtl: boolean;

  constructor(
    node: ArkNode,
    emit: (nodeId: string, event: string, value: Object) => void,
    applySpans: boolean,
    isRtl: boolean = false
  ) {
    this.node = node;
    this.emit = emit;
    this.applySpans = applySpans;
    this.isRtl = isRtl;
  }

  public applyNormalAttribute(instance: GridItemAttribute): void {
    if (this.applySpans) {
      if (this.node.props.rowStart !== undefined) instance.rowStart(this.node.props.rowStart);
      if (this.node.props.rowEnd !== undefined) instance.rowEnd(this.node.props.rowEnd);
      if (this.node.props.columnStart !== undefined) instance.columnStart(this.node.props.columnStart);
      if (this.node.props.columnEnd !== undefined) instance.columnEnd(this.node.props.columnEnd);
    }
    if (this.node.props.selected !== undefined) instance.selected(this.node.props.selected);
    if (this.node.props.selectable !== undefined) instance.selectable(this.node.props.selectable);
    applyArkCommonModifiers<GridItemAttribute>(
      instance,
      this.node.modifiers,
      this.node.id,
      this.emit,
      true,
      true,
      this.isRtl
    );
  }
}

@Component
struct ArkFlexNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private layoutKeys: string[] = [];
  @State private isRtl: boolean = false;

  aboutToAppear(): void {
    this.syncNode();
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next !== undefined) {
      const k = flexLayoutKey(next);
      if (this.layoutKeys.length !== 1 || this.layoutKeys[0] !== k) {
        this.layoutKeys = [k];
      }
    }
  }

  build() {
    Column() {
      if (this.node !== undefined) {
        ForEach(this.layoutKeys, (_k: string) => {
          if (this.node !== undefined) {
            Flex(buildFlexOptions(this.node)) {
              ForEach(this.node.children, (child: ArkNode) => {
                if (child.type === 'Blank') {
                  Blank(
                    child.props.minStr !== undefined
                      ? child.props.minStr
                      : (child.props.minNum !== undefined ? child.props.minNum : 0)
                  )
                    .color(child.props.color !== undefined ? child.props.color : Color.Transparent)
                    .attributeModifier(
                      new ArkNodeModifier<BlankAttribute>(
                        child.modifiers,
                        child.id,
                        this.host.emit,
                        true,
                        true,
                        this.isRtl
                      )
                    )
                    .animation(extractArkAnimation(child.modifiers))
                } else {
                  ArkNodeView({ nodeId: child.id, host: this.host })
                    .layoutWeight(getLayoutWeight(child.modifiers))
                    .alignSelf(
                      getAlignSelf(child.modifiers).length > 0
                        ? parseItemAlign(getAlignSelf(child.modifiers))
                        : ItemAlign.Auto
                    )
                    .zIndex(getZIndex(child.modifiers))
                    .visibility(extractArkVisibility(child.modifiers))
                }
              }, (child: ArkNode) => childForEachKey(child))
            }
            .width(
              hasModifier(this.node.modifiers, 'width') || hasModifier(this.node.modifiers, 'size')
                ? undefined
                : '100%'
            )
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
            .attributeModifier(
              new ArkNodeModifier<FlexAttribute>(
                this.node.modifiers,
                this.node.id,
                this.host.emit,
                true,
                true,
                this.isRtl
              )
            )
            .animation(extractArkAnimation(this.node.modifiers))
          }
        }, (k: string) => k)
      }
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
struct ArkGridNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private layoutKeys: string[] = [];
  @State private isRtl: boolean = false;

  aboutToAppear(): void {
    this.syncNode();
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next !== undefined) {
      const k = gridLayoutKey(next);
      if (this.layoutKeys.length !== 1 || this.layoutKeys[0] !== k) {
        this.layoutKeys = [k];
      }
    }
  }

  build() {
    Stack() {
      if (this.node !== undefined) {
        ForEach(this.layoutKeys, (_k: string) => {
          if (this.node !== undefined) {
            Grid(this.host.getScroller(this.node.id), buildGridLayoutOptions(this.node)) {
              ForEach(this.node.children, (child: ArkNode) => {
                if (child.type === 'GridItem') {
                  GridItem() {
                    ArkNodeView({ nodeId: child.id, host: this.host, unwrapListItem: true })
                  }
                  .attributeModifier(
                    new ArkGridItemModifier(
                      child,
                      this.host.emit,
                      this.node !== undefined &&
                        this.node.props.columnsTemplate !== undefined &&
                        this.node.props.columnsTemplate.length > 0 &&
                        this.node.props.rowsTemplate !== undefined &&
                        this.node.props.rowsTemplate.length > 0,
                      this.isRtl
                    )
                  )
                  .animation(extractArkAnimation(child.modifiers))
                } else {
                  GridItem() {
                    ArkNodeView({ nodeId: child.id, host: this.host })
                  }
                  .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
                }
              }, (child: ArkNode) => gridChildKey(child))
            }
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
            .attributeModifier(new ArkGridModifier(this.node, this.host.emit, this.isRtl))
            .animation(extractArkAnimation(this.node.modifiers))
          }
        }, (k: string) => k)
      }
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
struct ArkTabsNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private posKeys: string[] = [];
  @State private currentIndex: number = 0;
  @State private isRtl: boolean = false;
  private lastPropIndex: number | undefined = undefined;

  aboutToAppear(): void {
    this.syncNode();
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next !== undefined) {
      const k = next.props.barPosition === 'end' ? 'end' : 'start';
      if (this.posKeys.length !== 1 || this.posKeys[0] !== k) {
        this.posKeys = [k];
      }
      if (next.props.selectedIndex !== undefined && next.props.selectedIndex !== this.lastPropIndex) {
        this.lastPropIndex = next.props.selectedIndex;
        this.currentIndex = next.props.selectedIndex;
      }
    }
  }

  @Builder
  private renderTabBarNode(targetId: string) {
    ArkNodeView({ nodeId: targetId, host: this.host })
  }

  build() {
    Stack() {
      if (this.node !== undefined) {
        ForEach(this.posKeys, (_pos: string) => {
          if (this.node !== undefined) {
            Tabs({
              barPosition:
                this.node.props.barPosition === 'end' ? BarPosition.End : BarPosition.Start,
              index: this.currentIndex,
              controller: this.host.getTabsController(this.node.id)
            }) {
              ForEach(this.node.children, (child: ArkNode) => {
                if (child.headerNode !== undefined) {
                  TabContent() {
                    ArkNodeView({ nodeId: child.id, host: this.host, unwrapListItem: true })
                  }
                  .tabBar(this.renderTabBarNode(child.headerNode.id))
                  .attributeModifier(
                    new ArkNodeModifier<TabContentAttribute>(
                      child.modifiers,
                      child.id,
                      this.host.emit,
                      true,
                      true,
                      this.isRtl
                    )
                  )
                  .animation(extractArkAnimation(child.modifiers))
                } else {
                  TabContent() {
                    ArkNodeView({ nodeId: child.id, host: this.host, unwrapListItem: true })
                  }
                  .tabBar(child.props.tabTitle !== undefined ? child.props.tabTitle : '')
                  .attributeModifier(
                    new ArkNodeModifier<TabContentAttribute>(
                      child.modifiers,
                      child.id,
                      this.host.emit,
                      true,
                      true,
                      this.isRtl
                    )
                  )
                  .animation(extractArkAnimation(child.modifiers))
                }
              }, (child: ArkNode) => tabChildKey(child))
            }
            .vertical(this.node.props.vertical === true)
            .scrollable(this.node.props.scrollableBool !== false)
            .barMode(this.node.props.barMode === 'scrollable' ? BarMode.Scrollable : BarMode.Fixed)
            .barWidth(
              this.node.props.barWidthStr !== undefined
                ? this.node.props.barWidthStr
                : (this.node.props.barWidthNum !== undefined ? this.node.props.barWidthNum : undefined)
            )
            .barHeight(this.node.props.barHeight !== undefined ? this.node.props.barHeight : undefined)
            .animationDuration(
              this.node.props.animationDuration !== undefined ? this.node.props.animationDuration : 250
            )
            .onChange((index: number) => {
              this.currentIndex = index;
              if (this.node !== undefined && this.node.props.selectedIndex !== undefined) {
                this.lastPropIndex = index;
              }
              if (this.node !== undefined && this.node.props.hasOnChange === true) {
                this.host.emit(this.node.id, 'onChange', index);
              }
            })
            .onTabBarClick((index: number) => {
              if (this.node !== undefined && this.node.props.hasOnTabBarClick === true) {
                this.host.emit(this.node.id, 'onTabBarClick', index);
              }
            })
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
            .attributeModifier(
              new ArkNodeModifier<TabsAttribute>(
                this.node.modifiers,
                this.node.id,
                this.host.emit,
                true,
                true,
                this.isRtl
              )
            )
            .animation(extractArkAnimation(this.node.modifiers))
          }
        }, (pos: string) => pos)
      }
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
struct ArkSwiperNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private currentIndex: number = 0;
  @State private isRtl: boolean = false;
  private lastPropIndex: number | undefined = undefined;

  aboutToAppear(): void {
    this.syncNode();
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next !== undefined && next.props.selectedIndex !== undefined) {
      if (next.props.selectedIndex !== this.lastPropIndex) {
        this.lastPropIndex = next.props.selectedIndex;
        this.currentIndex = next.props.selectedIndex;
      }
    }
  }

  build() {
    if (this.node !== undefined) {
      Swiper(this.host.getSwiperController(this.node.id)) {
        ForEach(this.node.children, (child: ArkNode) => {
          ArkNodeView({ nodeId: child.id, host: this.host })
        }, (child: ArkNode) => childForEachKey(child))
      }
      .index(this.currentIndex)
      .autoPlay(this.node.props.autoPlay === true)
      .interval(this.node.props.interval !== undefined ? this.node.props.interval : 3000)
      .indicator(this.node.props.indicator !== false)
      .loop(this.node.props.loop !== false)
      .duration(this.node.props.duration !== undefined ? this.node.props.duration : 400)
      .vertical(this.node.props.vertical === true)
      .itemSpace(this.node.props.itemSpace !== undefined ? this.node.props.itemSpace : 0)
      .displayCount(
        this.node.props.displayCount !== undefined && this.node.props.displayCount > 0
          ? this.node.props.displayCount
          : 1
      )
      .disableSwipe(this.node.props.disableSwipe === true)
      .onChange((index: number) => {
        this.currentIndex = index;
        if (this.node !== undefined && this.node.props.selectedIndex !== undefined) {
          this.lastPropIndex = index;
        }
        if (this.node !== undefined && this.node.props.hasOnChange === true) {
          this.host.emit(this.node.id, 'onChange', index);
        }
      })
      .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
      .attributeModifier(
        new ArkNodeModifier<SwiperAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
    }
  }
}

@Component
struct ArkRefreshNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private isRefreshing: boolean = false;
  @State private isRtl: boolean = false;
  private lastPropRefreshing: boolean = false;
  private lastRefreshGen: number = -1;

  aboutToAppear(): void {
    this.syncNode();
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next !== undefined) {
      const want = next.props.refreshing === true;
      const gen = next.props.refreshGen !== undefined ? next.props.refreshGen : 0;
      if (want !== this.lastPropRefreshing || gen !== this.lastRefreshGen) {
        this.lastPropRefreshing = want;
        this.lastRefreshGen = gen;
        this.isRefreshing = want;
      }
    }
  }

  build() {
    if (this.node !== undefined) {
      Refresh({
        refreshing: $$this.isRefreshing,
        promptText: this.node.props.promptText !== undefined ? this.node.props.promptText : ''
      }) {
        if (this.node.children.length === 1) {
          ArkNodeView({ nodeId: this.node.children[0].id, host: this.host })
        } else {
          Column() {
            ForEach(this.node.children, (child: ArkNode) => {
              ArkNodeView({ nodeId: child.id, host: this.host })
            }, (child: ArkNode) => childForEachKey(child))
          }
          .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          .width('100%')
          .height(this.host.isMatchVertical ? undefined : '100%')
        }
      }
      .pullDownRatio(
        this.node.props.pullDownRatio !== undefined ? this.node.props.pullDownRatio : 0.6
      )
      .refreshOffset(
        this.node.props.refreshOffset !== undefined ? this.node.props.refreshOffset : 64
      )
      .pullToRefresh(this.node.props.pullToRefresh !== false)
      .onStateChange((state: RefreshStatus) => {
        if (this.node !== undefined && this.node.props.hasOnStateChange === true) {
          this.host.emit(this.node.id, 'onStateChange', resolveRefreshStateName(state));
        }
      })
      .onRefreshing(() => {
        if (this.node !== undefined && this.node.props.hasOnRefreshing === true) {
          this.host.emit(this.node.id, 'onRefreshing', true);
        }
      })
      .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
      .attributeModifier(
        new ArkNodeModifier<RefreshAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
    }
  }
}

@Component
struct ArkPopupNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private popupOpen: boolean = false;
  @State private isRtl: boolean = false;
  private mounted: boolean = false;
  private dismissedByUser: boolean = false;

  aboutToAppear(): void {
    this.syncNode();
  }

  aboutToDisappear(): void {
    this.mounted = false;
    this.dismissedByUser = false;
    this.popupOpen = false;
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next === undefined) return;
    const want = next.props.popupOpen === true;
    if (!want) {
      this.dismissedByUser = false;
    }
    if (!this.mounted) return;
    if (want && !this.popupOpen && !this.dismissedByUser) {
      this.popupOpen = true;
    } else if (!want && this.popupOpen) {
      this.popupOpen = false;
    }
  }

  @Builder
  private customPopupBuilder() {
    Column() {
      if (this.node !== undefined && this.node.extraChildren !== undefined) {
        ForEach(this.node.extraChildren, (child: ArkNode) => {
          ArkNodeView({ nodeId: child.id, host: this.host })
        }, (child: ArkNode) => childForEachKey(child))
      }
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
    .padding(12)
  }

  private buildStandardPopupOptions(node: ArkNode): PopupOptions {
    const opts: PopupOptions = {
      message: node.props.message !== undefined ? node.props.message : '',
      placement: parsePlacement(node.props.placement),
      enableArrow: node.props.enableArrow !== false,
      mask: node.props.mask !== false,
      autoCancel: node.props.autoCancel !== false,
      radius: node.props.radiusNum !== undefined ? node.props.radiusNum : 16,
      onStateChange: (event) => {
        if (!event.isVisible) {
          this.dismissedByUser = true;
          if (this.popupOpen) {
            this.popupOpen = false;
          }
        }
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.hasOnStateChange === true) {
          this.host.emit(this.nodeId, 'onStateChange', event.isVisible);
        }
      }
    };
    if (node.props.popupColor !== undefined) {
      opts.popupColor = node.props.popupColor;
      opts.backgroundBlurStyle = BlurStyle.NONE;
    }
    if (node.props.primaryButton !== undefined) {
      const pBtn = node.props.primaryButton;
      opts.primaryButton = {
        value: pBtn.value,
        action: () => {
          this.dismissedByUser = true;
          this.popupOpen = false;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && latest.props.hasOnAction === true) {
            this.host.emit(
              this.nodeId,
              'onAction',
              pBtn.actionId !== undefined ? pBtn.actionId : 'primary'
            );
          }
        }
      };
    }
    if (node.props.secondaryButton !== undefined) {
      const sBtn = node.props.secondaryButton;
      opts.secondaryButton = {
        value: sBtn.value,
        action: () => {
          this.dismissedByUser = true;
          this.popupOpen = false;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && latest.props.hasOnAction === true) {
            this.host.emit(
              this.nodeId,
              'onAction',
              sBtn.actionId !== undefined ? sBtn.actionId : 'secondary'
            );
          }
        }
      };
    }
    return opts;
  }

  private buildCustomPopupOptions(node: ArkNode): CustomPopupOptions {
    const opts: CustomPopupOptions = {
      builder: () => {
        this.customPopupBuilder();
      },
      placement: parsePlacement(node.props.placement),
      enableArrow: node.props.enableArrow !== false,
      mask: node.props.mask !== false,
      autoCancel: node.props.autoCancel !== false,
      radius: node.props.radiusNum !== undefined ? node.props.radiusNum : 16,
      onStateChange: (event) => {
        if (!event.isVisible) {
          this.dismissedByUser = true;
          if (this.popupOpen) {
            this.popupOpen = false;
          }
        }
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.hasOnStateChange === true) {
          this.host.emit(this.nodeId, 'onStateChange', event.isVisible);
        }
      }
    };
    if (node.props.popupColor !== undefined) {
      opts.popupColor = node.props.popupColor;
      opts.backgroundBlurStyle = BlurStyle.NONE;
    }
    return opts;
  }

  build() {
    if (this.node !== undefined) {
      if (this.node.extraChildren !== undefined && this.node.extraChildren.length > 0) {
        Column() {
          ForEach(this.node.children, (child: ArkNode) => {
            ArkNodeView({ nodeId: child.id, host: this.host })
          }, (child: ArkNode) => childForEachKey(child))
        }
        .onAppear(() => {
          this.mounted = true;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && latest.props.popupOpen === true && !this.dismissedByUser) {
            this.popupOpen = true;
          }
          if (latest !== undefined && hasModifier(latest.modifiers, 'onAppear')) {
            this.host.emit(this.nodeId, 'modifier:onAppear', true);
          }
        })
        .bindPopup(this.popupOpen, this.buildCustomPopupOptions(this.node))
        .attributeModifier(
          new ArkNodeModifier<ColumnAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            false,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else {
        Column() {
          ForEach(this.node.children, (child: ArkNode) => {
            ArkNodeView({ nodeId: child.id, host: this.host })
          }, (child: ArkNode) => childForEachKey(child))
        }
        .onAppear(() => {
          this.mounted = true;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && latest.props.popupOpen === true && !this.dismissedByUser) {
            this.popupOpen = true;
          }
          if (latest !== undefined && hasModifier(latest.modifiers, 'onAppear')) {
            this.host.emit(this.nodeId, 'modifier:onAppear', true);
          }
        })
        .bindPopup(this.popupOpen, this.buildStandardPopupOptions(this.node))
        .attributeModifier(
          new ArkNodeModifier<ColumnAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            false,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      }
    }
  }
}

class ArkCustomDialogParams {
  public nodeId: string;
  public host: ArkHostBridge;

  constructor(nodeId: string, host: ArkHostBridge) {
    this.nodeId = nodeId;
    this.host = host;
  }
}

@Component
struct ArkCustomDialogBody {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Provide('arkHostRevision') dialogRevision: number = 0;
  @Provide('arkSlotVersion') dialogSlotVersion: number = 0;
  @State private contentNodes: ArkNode[] = [];
  @State private cornerRadius: number = 20;
  @State private bgColor: string = '#ffffff';
  @State private widthStr: string = '88%';
  @State private widthNum: number | undefined = undefined;
  @State private isRtl: boolean = false;
  private unsub?: () => void;
  private unsubSlot?: () => void;

  aboutToAppear(): void {
    this.refresh();
    this.unsub = this.host.subscribeRevision(() => {
      this.refresh();
    });
    this.unsubSlot = this.host.subscribeSlotVersion(() => {
      this.dialogSlotVersion += 1;
    });
  }

  aboutToDisappear(): void {
    if (this.unsub !== undefined) {
      this.unsub();
      this.unsub = undefined;
    }
    if (this.unsubSlot !== undefined) {
      this.unsubSlot();
      this.unsubSlot = undefined;
    }
  }

  private refresh(): void {
    const node = this.host.getNode(this.nodeId);
    this.isRtl = this.host.isRtl;
    if (node !== undefined) {
      this.contentNodes = node.extraChildren !== undefined ? node.extraChildren : [];
      this.cornerRadius = node.props.cornerRadius !== undefined ? node.props.cornerRadius : 20;
      this.bgColor =
        node.props.backgroundColor !== undefined
          ? node.props.backgroundColor
          : (this.host.isDark ? '#1c1c1e' : '#ffffff');
      if (node.props.dialogWidthStr !== undefined) {
        this.widthStr = node.props.dialogWidthStr;
        this.widthNum = undefined;
      } else if (node.props.dialogWidthNum !== undefined) {
        this.widthNum = node.props.dialogWidthNum;
      } else {
        this.widthStr = '88%';
        this.widthNum = undefined;
      }
    } else {
      this.contentNodes = [];
    }
    this.dialogRevision += 1;
  }

  build() {
    Column() {
      ForEach(this.contentNodes, (child: ArkNode) => {
        ArkNodeView({ nodeId: child.id, host: this.host })
      }, (child: ArkNode) => childForEachKey(child))
    }
    .width(this.widthNum !== undefined ? this.widthNum : this.widthStr)
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
    .backgroundColor(this.bgColor)
    .borderRadius(this.cornerRadius)
    .clip(true)
    .shadow({
      radius: 24,
      color: '#26000000',
      offsetX: 0,
      offsetY: 8
    })
  }
}

@Builder
function buildArkCustomDialog(params: ArkCustomDialogParams) {
  ArkCustomDialogBody({ nodeId: params.nodeId, host: params.host })
}

@Component
struct ArkCustomDialogNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  private mounted: boolean = false;
  private showing: boolean = false;
  private dismissedByUser: boolean = false;
  private contentNode?: ComponentContent<ArkCustomDialogParams>;
  private closedByCode: Set<ComponentContent<ArkCustomDialogParams>> =
    new Set<ComponentContent<ArkCustomDialogParams>>();

  aboutToAppear(): void {
    this.mounted = true;
    this.syncNode();
  }

  aboutToDisappear(): void {
    this.mounted = false;
    this.dismissedByUser = false;
    this.closeDialog();
  }

  private closeDialog(): void {
    if (this.contentNode !== undefined && this.showing) {
      const target = this.contentNode;
      this.closedByCode.add(target);
      this.showing = false;
      this.contentNode = undefined;
      try {
        this.getUIContext().getPromptAction().closeCustomDialog(target);
      } catch (_error) {
        this.closedByCode.delete(target);
        try {
          target.dispose();
        } catch (_disposeErr) {
          // Ignore dispose failures.
        }
      }
    } else {
      this.showing = false;
      this.contentNode = undefined;
    }
  }

  private syncNode(): void {
    if (!this.mounted) return;
    const node = this.host.getNode(this.nodeId);
    if (node === undefined) return;
    const want = node.props.isPresented === true;
    if (!want) {
      this.dismissedByUser = false;
    }
    if (want && !this.showing && !this.dismissedByUser) {
      this.showing = true;
      try {
        const uiContext = this.getUIContext();
        const params = new ArkCustomDialogParams(node.id, this.host);
        const content = new ComponentContent<ArkCustomDialogParams>(
          uiContext,
          wrapBuilder(buildArkCustomDialog),
          params
        );
        this.contentNode = content;
        const opts: promptAction.BaseDialogOptions = {
          alignment: resolveCustomDialogAlignment(node.props.dialogAlignment),
          autoCancel: node.props.autoCancel !== false,
          isModal: true,
          onDidDisappear: () => {
            const wasProgrammatic = this.closedByCode.has(content);
            this.closedByCode.delete(content);
            if (this.contentNode === content) {
              this.showing = false;
              this.contentNode = undefined;
            }
            if (!wasProgrammatic) {
              this.dismissedByUser = true;
            }
            try {
              content.dispose();
            } catch (_error) {
              // Ignore dispose errors.
            }
            const latest = this.host.getNode(this.nodeId);
            if (!wasProgrammatic && latest !== undefined && latest.props.hasOnDismiss === true) {
              this.host.emit(this.nodeId, 'onDismiss', true);
            }
          }
        };
        uiContext.getPromptAction().openCustomDialog(content, opts);
      } catch (_error) {
        this.showing = false;
        this.contentNode = undefined;
      }
    } else if (!want && this.showing) {
      this.closeDialog();
    }
  }

  build() {
    Stack().width(0).height(0)
  }
}

@Component
struct ArkSheetNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private sheetOpen: boolean = false;
  @State private isRtl: boolean = false;
  private mounted: boolean = false;
  private openGen: number = 0;
  private closedGen: number = 0;
  private dismissedByUserGen: number = -1;

  aboutToAppear(): void {
    this.syncNode();
  }

  aboutToDisappear(): void {
    this.mounted = false;
    this.closedGen = this.openGen;
    this.sheetOpen = false;
    this.host.activeSheetTopVp = 0;
  }

  private updateSheetTopFromHeightPx(heightPx: number): void {
    if (!Number.isFinite(heightPx) || heightPx <= 0) {
      return;
    }
    try {
      const uiCtx = this.host.getUIContext();
      const info = display.getDefaultDisplaySync();
      const topPx = Math.max(0, info.height - heightPx);
      const topVp = uiCtx.px2vp(topPx);
      if (Number.isFinite(topVp) && topVp >= 0) {
        this.host.activeSheetTopVp = topVp;
        this.host.notifySheetGeometry();
      }
    } catch (_error) {
      // Ignore transient display lookup errors.
    }
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next === undefined) {
      return;
    }
    const wantOpen = next.props.isPresented === true;
    if (!wantOpen) {
      this.dismissedByUserGen = -1;
    }
    if (!this.mounted) {
      return;
    }
    if (wantOpen && !this.sheetOpen && this.dismissedByUserGen !== this.openGen) {
      this.openGen += 1;
      this.sheetOpen = true;
    } else if (!wantOpen && this.sheetOpen) {
      this.closedGen = this.openGen;
      this.sheetOpen = false;
    }
  }

  private resolveSingleDetent(spec: string, numVal: number, screenHeightVp: number): SheetSize | Length {
    if (spec === 'large') return SheetSize.LARGE;
    if (spec === 'medium') return SheetSize.MEDIUM;
    if (spec === 'fitContent') return SheetSize.FIT_CONTENT;
    if (numVal >= 0.95 && numVal <= 1) {
      return SheetSize.LARGE;
    }
    if (numVal > 0 && numVal < 0.95) {
      return Math.round(numVal * screenHeightVp);
    }
    if (numVal > 1) {
      return Math.round(numVal);
    }
    return SheetSize.MEDIUM;
  }

  private buildSheetOptions(node: ArkNode): SheetOptions {
    let screenHeightVp = 800;
    try {
      const info = display.getDefaultDisplaySync();
      const density = info.densityPixels > 0 ? info.densityPixels : 3;
      screenHeightVp = info.height / density;
    } catch (_error) {
      screenHeightVp = 800;
    }
    const availableSheetHeightVp = Math.max(200, screenHeightVp - this.host.topAvoidVp - 8);
    const detents = node.props.detents;
    const detentNums = node.props.detentNums;
    let resolvedDetents:
      | [SheetSize | Length, (SheetSize | Length)?, (SheetSize | Length)?]
      | undefined = undefined;
    let singleHeight: SheetSize | Length | undefined = undefined;
    if (detents !== undefined && detents.length > 0) {
      const d0 = this.resolveSingleDetent(
        detents[0],
        detentNums !== undefined && detentNums.length > 0 ? detentNums[0] : 0,
        availableSheetHeightVp
      );
      if (detents.length >= 3) {
        const d1 = this.resolveSingleDetent(
          detents[1],
          detentNums !== undefined && detentNums.length > 1 ? detentNums[1] : 0,
          availableSheetHeightVp
        );
        const d2 = this.resolveSingleDetent(
          detents[2],
          detentNums !== undefined && detentNums.length > 2 ? detentNums[2] : 0,
          availableSheetHeightVp
        );
        resolvedDetents = [d0, d1, d2];
      } else if (detents.length === 2) {
        const d1 = this.resolveSingleDetent(
          detents[1],
          detentNums !== undefined && detentNums.length > 1 ? detentNums[1] : 0,
          availableSheetHeightVp
        );
        resolvedDetents = [d0, d1];
      } else {
        singleHeight = d0;
      }
    }

    const capturedGen = this.openGen;
    const opts: SheetOptions = {
      dragBar: node.props.dragBar !== false,
      showClose: node.props.showClose !== false,
      enableOutsideInteractive: node.props.enableOutsideInteractive === true,
      onAppear: () => {
        this.host.notifySheetGeometry();
        setTimeout(() => {
          this.host.notifySheetGeometry();
        }, 60);
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.hasOnAppear === true) {
          this.host.emit(this.nodeId, 'onAppear', true);
        }
      },
      onHeightDidChange: (heightPx: number) => {
        this.updateSheetTopFromHeightPx(heightPx);
      },
      onDetentsDidChange: (heightPx: number) => {
        this.updateSheetTopFromHeightPx(heightPx);
      },
      onDisappear: () => {
        this.host.activeSheetTopVp = 0;
        if (capturedGen !== this.openGen) {
          return;
        }
        const wasProgrammatic = this.closedGen === capturedGen;
        if (this.sheetOpen) {
          this.sheetOpen = false;
        }
        const latest = this.host.getNode(this.nodeId);
        if (!wasProgrammatic && latest !== undefined && latest.props.hasOnDismiss === true) {
          this.host.emit(this.nodeId, 'onDismiss', true);
        }
      },
      onWillDismiss: (dismissAction: DismissSheetAction) => {
        const latest = this.host.getNode(this.nodeId);
        const props = latest !== undefined ? latest.props : node.props;
        const reason = dismissAction.reason;
        if (reason === DismissReason.PRESS_BACK && props.dismissOnBack === false) {
          return;
        }
        if (reason === DismissReason.TOUCH_OUTSIDE && props.dismissOnOutside === false) {
          return;
        }
        this.dismissedByUserGen = capturedGen;
        dismissAction.dismiss();
      },
      onWillSpringBackWhenDismiss: (_springBackAction: SpringBackAction) => {
        // Without this handler, ArkUI springs the sheet back to its detent before
        // running onWillDismiss when dragging down to dismiss, causing a visible flash.
      }
    };
    if (resolvedDetents !== undefined) {
      opts.detents = resolvedDetents;
    } else if (singleHeight !== undefined) {
      opts.height = singleHeight;
    } else {
      opts.height = SheetSize.MEDIUM;
    }
    if (node.props.backgroundColor !== undefined) {
      opts.backgroundColor = node.props.backgroundColor;
      opts.blurStyle = BlurStyle.NONE;
    }
    if (node.props.maskColor !== undefined) {
      opts.maskColor = node.props.maskColor;
    }
    if (node.props.cornerRadius !== undefined && node.props.cornerRadius >= 0) {
      const radius: BorderRadiuses = {
        topLeft: node.props.cornerRadius,
        topRight: node.props.cornerRadius
      };
      opts.radius = radius;
    }
    if (node.props.title !== undefined && node.props.title.length > 0) {
      const titleOpt: SheetTitleOptions = { title: node.props.title };
      if (node.props.subtitle !== undefined && node.props.subtitle.length > 0) {
        titleOpt.subtitle = node.props.subtitle;
      }
      opts.title = titleOpt;
    }
    if (node.props.preferType === 'center') {
      opts.preferType = SheetType.CENTER;
    } else if (node.props.preferType === 'popup') {
      opts.preferType = SheetType.POPUP;
    } else {
      opts.preferType = SheetType.BOTTOM;
    }
    return opts;
  }

  @Builder
  private sheetContentBuilder() {
    Column() {
      if (this.node !== undefined && this.node.extraChildren !== undefined) {
        ForEach(this.node.extraChildren, (child: ArkNode) => {
          ArkNodeView({ nodeId: child.id, host: this.host })
        }, (child: ArkNode) => childForEachKey(child))
      }
    }
    .width('100%')
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }

  build() {
    if (this.node !== undefined) {
      Column() {
        ForEach(this.node.children, (child: ArkNode) => {
          ArkNodeView({ nodeId: child.id, host: this.host })
        }, (child: ArkNode) => childForEachKey(child))
      }
      .width(this.node.children.length === 0 ? 0 : undefined)
      .height(this.node.children.length === 0 ? 0 : undefined)
      .onAppear(() => {
        this.mounted = true;
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.isPresented === true) {
          this.openGen += 1;
          this.sheetOpen = true;
        }
        if (latest !== undefined && hasModifier(latest.modifiers, 'onAppear')) {
          this.host.emit(this.nodeId, 'modifier:onAppear', true);
        }
      })
      .bindSheet($$this.sheetOpen, this.sheetContentBuilder(), this.buildSheetOptions(this.node))
      .attributeModifier(
        new ArkNodeModifier<ColumnAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          false,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
    }
  }
}

function menuItemKey(item: ArkMenuItemNode, index: number): string {
  const subLen = item.subitems !== undefined ? item.subitems.length : 0;
  return (
    item.id +
    '_' +
    String(index) +
    '|' +
    item.title +
    '|' +
    (item.labelInfo ?? '') +
    '|' +
    (item.icon ?? '') +
    '|' +
    (item.selected === true ? '1' : '0') +
    '|' +
    (item.destructive === true ? '1' : '0') +
    '|' +
    (item.disabled === true ? '1' : '0') +
    '|' +
    String(subLen)
  );
}

@Component
struct ArkMenuNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private menuOpen: boolean = false;
  @State private isRtl: boolean = false;
  private mounted: boolean = false;
  private dismissedByUser: boolean = false;

  aboutToAppear(): void {
    this.syncNode();
  }

  aboutToDisappear(): void {
    this.mounted = false;
    this.dismissedByUser = false;
    this.menuOpen = false;
  }

  private isControlled(node: ArkNode): boolean {
    if (node.props.trigger === 'controlled') {
      return true;
    }
    return node.props.trigger === undefined && node.props.menuOpen !== undefined;
  }

  private syncNode(): void {
    const next = this.host.getNode(this.nodeId);
    this.node = next;
    this.isRtl = this.host.isRtl;
    if (next === undefined) {
      return;
    }
    if (this.isControlled(next)) {
      const wantOpen = next.props.menuOpen === true;
      if (!wantOpen) {
        this.dismissedByUser = false;
      }
      if (!this.mounted) {
        return;
      }
      if (wantOpen && !this.menuOpen && !this.dismissedByUser) {
        this.menuOpen = true;
      } else if (!wantOpen && this.menuOpen) {
        this.menuOpen = false;
      }
    }
  }

  private itemColor(item: ArkMenuItemNode): ResourceColor {
    if (item.destructive === true) {
      return '#dc2626';
    }
    return this.host.isDark ? '#f5f5f7' : '#182431';
  }

  private buildMenuItemOpts(item: ArkMenuItemNode, withSubmenu: boolean): MenuItemOptions {
    const opts: MenuItemOptions = {
      content: item.title,
      labelInfo: item.labelInfo
    };
    if (item.icon !== undefined && item.icon.length > 0) {
      const symRes = resolveSymbolResource(item.icon);
      if (symRes !== undefined) {
        const mod = new SymbolGlyphModifier(symRes);
        mod.fontColor([this.itemColor(item)]);
        mod.fontSize(18);
        opts.symbolStartIcon = mod;
      } else {
        opts.startIcon = item.icon;
      }
    }
    if (withSubmenu) {
      opts.builder = () => {
        this.buildSubmenu(item.subitems !== undefined ? item.subitems : []);
      };
    }
    return opts;
  }

  @Builder
  private buildSubmenu(items: ArkMenuItemNode[]) {
    Menu() {
      this.buildItems(items)
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
    .backgroundColor(this.host.isDark ? '#1c1c1e' : '#ffffff')
  }

  @Builder
  private buildItems(items: ArkMenuItemNode[]) {
    ForEach(items, (item: ArkMenuItemNode) => {
      if (item.subitems !== undefined && item.subitems.length > 0) {
        MenuItem(this.buildMenuItemOpts(item, true))
          .selected(item.selected === true)
          .selectIcon(item.selected === true)
          .contentFontColor(this.itemColor(item))
          .enabled(item.disabled !== true)
      } else {
        MenuItem(this.buildMenuItemOpts(item, false))
          .selected(item.selected === true)
          .selectIcon(item.selected === true)
          .contentFontColor(this.itemColor(item))
          .enabled(item.disabled !== true)
          .onClick(() => {
            if (item.disabled !== true) {
              this.dismissedByUser = true;
              this.menuOpen = false;
              const latest = this.host.getNode(this.nodeId);
              if (latest !== undefined && latest.props.hasOnSelect === true) {
                this.host.emit(this.nodeId, 'onSelect', item.id.length > 0 ? item.id : item.title);
              }
            }
          })
      }
    }, (item: ArkMenuItemNode, index: number) => menuItemKey(item, index))
  }

  @Builder
  private buildRootMenu() {
    Menu() {
      if (this.node !== undefined) {
        if (this.node.props.title !== undefined && this.node.props.title.length > 0) {
          MenuItemGroup({ header: this.node.props.title }) {
            this.buildItems(this.node.props.menuItems !== undefined ? this.node.props.menuItems : [])
          }
        } else {
          this.buildItems(this.node.props.menuItems !== undefined ? this.node.props.menuItems : [])
        }
      }
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
    .backgroundColor(this.host.isDark ? '#1c1c1e' : '#ffffff')
  }

  private buildMenuOptions(node: ArkNode): MenuOptions {
    const opts: MenuOptions = {
      placement: parsePlacement(node.props.placement),
      onAppear: () => {
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.hasOnAppear === true) {
          this.host.emit(this.nodeId, 'onAppear', true);
        }
      },
      onDisappear: () => {
        this.dismissedByUser = true;
        if (this.menuOpen) {
          this.menuOpen = false;
        }
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.hasOnDisappear === true) {
          this.host.emit(this.nodeId, 'onDisappear', true);
        }
      }
    };
    return opts;
  }

  build() {
    if (this.node !== undefined) {
      if (this.node.props.trigger === 'longPress') {
        Column() {
          ForEach(this.node.children, (child: ArkNode) => {
            ArkNodeView({ nodeId: child.id, host: this.host })
          }, (child: ArkNode) => childForEachKey(child))
        }
        .onAppear(() => {
          this.mounted = true;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && hasModifier(latest.modifiers, 'onAppear')) {
            this.host.emit(this.nodeId, 'modifier:onAppear', true);
          }
        })
        .bindContextMenu(this.buildRootMenu(), ResponseType.LongPress, {
          placement: parsePlacement(this.node.props.placement),
          onAppear: () => {
            const latest = this.host.getNode(this.nodeId);
            if (latest !== undefined && latest.props.hasOnAppear === true) {
              this.host.emit(this.nodeId, 'onAppear', true);
            }
          },
          onDisappear: () => {
            const latest = this.host.getNode(this.nodeId);
            if (latest !== undefined && latest.props.hasOnDisappear === true) {
              this.host.emit(this.nodeId, 'onDisappear', true);
            }
          }
        })
        .attributeModifier(
          new ArkNodeModifier<ColumnAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            false,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.isControlled(this.node)) {
        Column() {
          ForEach(this.node.children, (child: ArkNode) => {
            ArkNodeView({ nodeId: child.id, host: this.host })
          }, (child: ArkNode) => childForEachKey(child))
        }
        .onAppear(() => {
          this.mounted = true;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && latest.props.menuOpen === true && !this.dismissedByUser) {
            this.menuOpen = true;
          }
          if (latest !== undefined && hasModifier(latest.modifiers, 'onAppear')) {
            this.host.emit(this.nodeId, 'modifier:onAppear', true);
          }
        })
        .bindMenu(this.menuOpen, this.buildRootMenu(), this.buildMenuOptions(this.node))
        .attributeModifier(
          new ArkNodeModifier<ColumnAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            false,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else {
        Column() {
          ForEach(this.node.children, (child: ArkNode) => {
            ArkNodeView({ nodeId: child.id, host: this.host })
          }, (child: ArkNode) => childForEachKey(child))
        }
        .onAppear(() => {
          this.mounted = true;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && hasModifier(latest.modifiers, 'onAppear')) {
            this.host.emit(this.nodeId, 'modifier:onAppear', true);
          }
        })
        .parallelGesture(
          TapGesture().onAction(() => {
            if (this.mounted) {
              this.dismissedByUser = false;
              this.menuOpen = true;
            }
          })
        )
        .bindMenu(this.menuOpen, this.buildRootMenu(), this.buildMenuOptions(this.node))
        .attributeModifier(
          new ArkNodeModifier<ColumnAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            false,
            false,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      }
    }
  }
}

@Component
struct ArkRNHostNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @Consume('arkSlotVersion') @Watch('syncSlot') slotVersion: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private slotTag: number = 0;
  @State private isRtl: boolean = false;
  private lastReportedWidth: number = -1;
  private lastReportedOffsetX: number = Number.NaN;
  private lastReportedOffsetY: number = Number.NaN;
  private unsubscribeSheetGeometry?: () => void;

  aboutToAppear(): void {
    this.syncNode();
    this.syncSlot();
    this.unsubscribeSheetGeometry = this.host.subscribeSheetGeometry(() => {
      this.reportSlotFrame();
    });
  }

  aboutToDisappear(): void {
    if (this.unsubscribeSheetGeometry !== undefined) {
      this.unsubscribeSheetGeometry();
      this.unsubscribeSheetGeometry = undefined;
    }
  }

  private slotElemId(): string {
    return 'ark_slot_' + this.host.hostElemId + '_' + this.nodeId;
  }

  private reportSlotFrame(area?: Area): void {
    if (this.node === undefined) {
      return;
    }
    try {
      const uiCtx = this.host.getUIContext();
      const utils = uiCtx.getComponentUtils();
      const slotInfo = utils.getRectangleById(this.slotElemId());
      const hostInfo = utils.getRectangleById(this.host.hostElemId);
      let w =
        area !== undefined && typeof area.width === 'number' && Number.isFinite(area.width)
          ? area.width
          : uiCtx.px2vp(slotInfo.size.width);
      if (!Number.isFinite(w) || w < 0) {
        w = 0;
      }
      // Inside bindSheet, ComponentUtils.getRectangleById reports offsets relative to the
      // SheetPage container (~16vp drag-bar inset) rather than the screen top. Combine with
      // the live sheet top derived from onHeightDidChange/onDetentsDidChange when present.
      const slotX = uiCtx.px2vp(slotInfo.screenOffset.x);
      let slotY = uiCtx.px2vp(slotInfo.screenOffset.y);
      const sheetTopVp = this.host.activeSheetTopVp;
      if (sheetTopVp > 0 && slotY < sheetTopVp) {
        slotY = sheetTopVp + slotY;
      }
      const hostX = uiCtx.px2vp(hostInfo.screenOffset.x);
      const hostY = uiCtx.px2vp(hostInfo.screenOffset.y);
      if (
        !Number.isFinite(slotX) ||
        !Number.isFinite(slotY) ||
        !Number.isFinite(hostX) ||
        !Number.isFinite(hostY)
      ) {
        return;
      }
      const hasValidSize = w > 0 || slotInfo.size.height > 0;
      if (!hasValidSize) {
        return;
      }
      const dx = slotX - hostX;
      const dy = slotY - hostY;
      const wantWidth = this.node.props.matchContentsHorizontal !== true && w > 0;
      const widthChanged = wantWidth && Math.abs(w - this.lastReportedWidth) >= 0.5;
      const offsetChanged =
        Number.isNaN(this.lastReportedOffsetX) ||
        Number.isNaN(this.lastReportedOffsetY) ||
        Math.abs(dx - this.lastReportedOffsetX) >= 0.5 ||
        Math.abs(dy - this.lastReportedOffsetY) >= 0.5;
      if (widthChanged || offsetChanged) {
        if (wantWidth) {
          this.lastReportedWidth = w;
        }
        this.lastReportedOffsetX = dx;
        this.lastReportedOffsetY = dy;
        this.host.emit(
          this.node.id,
          'onSlotFrame',
          new ArkSlotFramePayload(w, dx, dy, wantWidth)
        );
      }
    } catch (_error) {
      // Ignore transient lookup failures before layout completes.
    }
  }

  private syncNode(): void {
    this.node = this.host.getNode(this.nodeId);
    this.isRtl = this.host.isRtl;
    this.syncSlot();
  }

  private syncSlot(): void {
    if (this.node !== undefined && this.node.props.slotId !== undefined) {
      const tag = this.host.getSlotTag(this.node.props.slotId);
      if (tag !== this.slotTag) {
        this.slotTag = tag;
      }
    }
  }

  private resolveSlotWidth(node: ArkNode): Length | undefined {
    if (hasModifier(node.modifiers, 'width') || hasModifier(node.modifiers, 'size')) {
      return undefined;
    }
    if (node.props.matchContentsHorizontal === true) {
      return node.props.slotWidth !== undefined && node.props.slotWidth > 0
        ? node.props.slotWidth
        : 0;
    }
    return '100%';
  }

  private resolveSlotHeight(node: ArkNode): Length | undefined {
    if (hasModifier(node.modifiers, 'height') || hasModifier(node.modifiers, 'size')) {
      return undefined;
    }
    if (node.props.matchContentsVertical === false) {
      return '100%';
    }
    return node.props.slotHeight !== undefined && node.props.slotHeight > 0
      ? node.props.slotHeight
      : 0;
  }

  build() {
    if (this.node !== undefined) {
      Stack({ alignContent: Alignment.TopStart }) {
        if (this.slotTag > 0) {
          ContentSlot(this.host.ctx.getContentForTag(this.slotTag))
        }
      }
      .id(this.slotElemId())
      .width(this.resolveSlotWidth(this.node))
      .height(this.resolveSlotHeight(this.node))
      .onAppear(() => {
        this.reportSlotFrame();
      })
      .onAreaChange((_oldArea: Area, newArea: Area) => {
        this.reportSlotFrame(newArea);
      })
      .onTouch((event: TouchEvent) => {
        if (this.slotTag > 0) {
          this.host.ctx.rnInstance.postTouchEventMessageToCpp(this.slotTag, event);
        }
      })
      .attributeModifier(
        new ArkNodeModifier<StackAttribute>(
          this.node.modifiers,
          this.node.id,
          this.host.emit,
          true,
          true,
          this.isRtl
        )
      )
      .animation(extractArkAnimation(this.node.modifiers))
    }
  }
}

@Component
export struct ArkNodeView {
  @Prop @Watch('syncNode') nodeId: string = '';
  public host!: ArkHostBridge;
  public unwrapListItem: boolean = false;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  @State private node: ArkNode | undefined = undefined;
  @State private isDark: boolean = false;
  @State private isRtl: boolean = false;

  aboutToAppear(): void {
    this.syncNode();
  }

  private syncNode(): void {
    this.node = this.host.getNode(this.nodeId);
    this.isDark = this.host.isDark;
    this.isRtl = this.host.isRtl;
  }

  @Builder
  private renderListHeaderOrFooter(targetId: string) {
    ArkNodeView({ nodeId: targetId, host: this.host })
  }

  @Builder
  private renderListItemContent(item: ArkNode) {
    ListItem() {
      ArkNodeView({ nodeId: item.id, host: this.host, unwrapListItem: true })
    }
    .selected(item.props.selected === true)
    .selectable(item.props.selectable !== false)
    .onSelect((isSelected: boolean) => {
      if (item.props.hasOnSelect === true) {
        this.host.emit(item.id, 'onSelect', isSelected);
      }
    })
    .attributeModifier(
      new ArkNodeModifier<ListItemAttribute>(
        item.modifiers,
        item.id,
        this.host.emit,
        true,
        true,
        this.isRtl
      )
    )
    .animation(extractArkAnimation(item.modifiers))
  }

  @Builder
  private renderContainerChild(child: ArkNode) {
    if (child.type === 'Blank') {
      Blank(
        child.props.minStr !== undefined
          ? child.props.minStr
          : (child.props.minNum !== undefined ? child.props.minNum : 0)
      )
        .color(child.props.color !== undefined ? child.props.color : Color.Transparent)
        .attributeModifier(
          new ArkNodeModifier<BlankAttribute>(
            child.modifiers,
            child.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(child.modifiers))
    } else if (getLayoutWeight(child.modifiers) !== undefined) {
      ArkNodeView({ nodeId: child.id, host: this.host })
        .layoutWeight(getLayoutWeight(child.modifiers)!)
        .alignSelf(
          getAlignSelf(child.modifiers).length > 0
            ? parseItemAlign(getAlignSelf(child.modifiers))
            : ItemAlign.Auto
        )
        .zIndex(getZIndex(child.modifiers))
        .visibility(extractArkVisibility(child.modifiers))
    } else if (getAlignSelf(child.modifiers).length > 0) {
      ArkNodeView({ nodeId: child.id, host: this.host })
        .alignSelf(parseItemAlign(getAlignSelf(child.modifiers)))
        .zIndex(getZIndex(child.modifiers))
        .visibility(extractArkVisibility(child.modifiers))
    } else {
      ArkNodeView({ nodeId: child.id, host: this.host })
        .zIndex(getZIndex(child.modifiers))
        .visibility(extractArkVisibility(child.modifiers))
    }
  }

  @Builder
  private renderStackChild(child: ArkNode) {
    if (getZIndex(child.modifiers) !== undefined) {
      ArkNodeView({ nodeId: child.id, host: this.host })
        .zIndex(getZIndex(child.modifiers)!)
        .visibility(extractArkVisibility(child.modifiers))
    } else {
      ArkNodeView({ nodeId: child.id, host: this.host })
        .visibility(extractArkVisibility(child.modifiers))
    }
  }

  build() {
    if (this.node !== undefined) {
      if (
        this.unwrapListItem &&
        (this.node.type === 'ListItem' ||
          this.node.type === 'GridItem' ||
          this.node.type === 'TabContent')
      ) {
        Column() {
          ForEach(this.node.children, (child: ArkNode) => {
            this.renderContainerChild(child)
          }, (child: ArkNode) => childForEachKey(child))
        }
        .width('100%')
        .height(this.node.type === 'TabContent' || this.node.type === 'GridItem' ? '100%' : undefined)
        .alignItems(HorizontalAlign.Start)
        .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
      } else if (this.node.type === 'Column' || this.node.type === 'HostRoot') {
        Column({ space: this.node.props.space !== undefined ? this.node.props.space : 0 }) {
          ForEach(this.node.children, (child: ArkNode) => {
            this.renderContainerChild(child)
          }, (child: ArkNode) => childForEachKey(child))
        }
        .alignItems(parseHorizontalAlign(this.node.props.alignItems))
        .justifyContent(parseFlexAlign(this.node.props.justifyContent))
        .reverse(this.node.props.reverse === true)
        .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
        .attributeModifier(
          new ArkNodeModifier<ColumnAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.node.type === 'Row') {
        Row({ space: this.node.props.space !== undefined ? this.node.props.space : 0 }) {
          ForEach(this.node.children, (child: ArkNode) => {
            this.renderContainerChild(child)
          }, (child: ArkNode) => childForEachKey(child))
        }
        .alignItems(parseVerticalAlign(this.node.props.alignItems))
        .justifyContent(parseFlexAlign(this.node.props.justifyContent))
        .reverse(this.node.props.reverse === true)
        .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
        .attributeModifier(
          new ArkNodeModifier<RowAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.node.type === 'Stack') {
        Stack({ alignContent: parseAlignment(this.node.props.alignContent) }) {
          ForEach(this.node.children, (child: ArkNode) => {
            this.renderStackChild(child)
          }, (child: ArkNode) => childForEachKey(child))
        }
        .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
        .attributeModifier(
          new ArkNodeModifier<StackAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.node.type === 'Scroll') {
        Scroll(this.host.getScroller(this.node.id)) {
          if (this.node.children.length === 1) {
            ArkNodeView({ nodeId: this.node.children[0].id, host: this.host })
          } else if (this.node.props.scrollable === 'horizontal') {
            Row() {
              ForEach(this.node.children, (child: ArkNode) => {
                this.renderContainerChild(child)
              }, (child: ArkNode) => childForEachKey(child))
            }
            .alignItems(VerticalAlign.Top)
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          } else {
            Column() {
              ForEach(this.node.children, (child: ArkNode) => {
                this.renderContainerChild(child)
              }, (child: ArkNode) => childForEachKey(child))
            }
            .alignItems(HorizontalAlign.Start)
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          }
        }
        .scrollable(resolveScrollDirection(this.node.props.scrollable))
        .scrollBar(parseScrollBarState(this.node.props.scrollBar))
        .scrollBarColor(
          this.node.props.scrollBarColor !== undefined ? this.node.props.scrollBarColor : undefined
        )
        .scrollBarWidth(
          this.node.props.scrollBarWidth !== undefined ? this.node.props.scrollBarWidth : undefined
        )
        .edgeEffect(parseEdgeEffect(this.node.props.edgeEffect))
        .enableScrollInteraction(this.node.props.enableScrollInteraction !== false)
        .nestedScroll(
          resolveNestedScroll(this.node.props.nestedScroll, this.node.props.insideRefresh === true)
        )
        .onDidScroll((xOffset: number, yOffset: number) => {
          if (this.node !== undefined && this.node.props.hasOnScroll === true) {
            let absX = xOffset;
            let absY = yOffset;
            try {
              const cur = this.host.getScroller(this.node.id).currentOffset();
              if (cur !== undefined && cur !== null) {
                absX = cur.xOffset;
                absY = cur.yOffset;
              }
            } catch (_error) {
              // Fallback to delta if scroller is detached.
            }
            this.host.emit(this.node.id, 'onScroll', new ArkScrollPayload(absX, absY));
          }
        })
        .onScrollEdge((side: Edge) => {
          if (this.node !== undefined && this.node.props.hasOnScrollEdge === true) {
            this.host.emit(this.node.id, 'onScrollEdge', resolveEdgeName(side));
          }
        })
        .onReachStart(() => {
          if (this.node !== undefined && this.node.props.hasOnReachStart === true) {
            this.host.emit(this.node.id, 'onReachStart', true);
          }
        })
        .onReachEnd(() => {
          if (this.node !== undefined && this.node.props.hasOnReachEnd === true) {
            this.host.emit(this.node.id, 'onReachEnd', true);
          }
        })
        .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
        .attributeModifier(
          new ArkNodeModifier<ScrollAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.node.type === 'List') {
        List({
          space: this.node.props.space !== undefined ? this.node.props.space : 0,
          initialIndex: this.node.props.initialIndex !== undefined ? this.node.props.initialIndex : 0,
          scroller: this.host.getListScroller(this.node.id)
        }) {
          ForEach(this.node.children, (child: ArkNode) => {
            if (child.type === 'ListItem') {
              this.renderListItemContent(child)
            } else if (child.type === 'ListItemGroup') {
              ListItemGroup({
                header: child.headerNode !== undefined
                  ? () => {
                    this.renderListHeaderOrFooter(child.headerNode!.id);
                  }
                  : undefined,
                footer: child.footerNode !== undefined
                  ? () => {
                    this.renderListHeaderOrFooter(child.footerNode!.id);
                  }
                  : undefined,
                space: child.props.space !== undefined ? child.props.space : 0
              }) {
                ForEach(child.children, (groupChild: ArkNode) => {
                  if (groupChild.type === 'ListItem') {
                    this.renderListItemContent(groupChild)
                  } else {
                    ListItem() {
                      ArkNodeView({ nodeId: groupChild.id, host: this.host })
                    }
                  }
                }, (groupChild: ArkNode) => listChildKey(groupChild))
              }
              .divider(buildListDivider(child.props.divider))
              .attributeModifier(
                new ArkNodeModifier<ListItemGroupAttribute>(
                  child.modifiers,
                  child.id,
                  this.host.emit,
                  true,
                  true,
                  this.isRtl
                )
              )
              .animation(extractArkAnimation(child.modifiers))
            } else {
              ListItem() {
                ArkNodeView({ nodeId: child.id, host: this.host })
              }
            }
          }, (child: ArkNode) => listChildKey(child))
        }
        .listDirection(
          this.node.props.listDirection === 'horizontal' ? Axis.Horizontal : Axis.Vertical
        )
        .lanes(
          this.node.props.lanes !== undefined && this.node.props.lanes > 1 ? this.node.props.lanes : 1
        )
        .divider(buildListDivider(this.node.props.divider))
        .scrollBar(parseScrollBarState(this.node.props.scrollBar))
        .edgeEffect(parseEdgeEffect(this.node.props.edgeEffect))
        .sticky(resolveStickyStyle(this.node.props.sticky))
        .chainAnimation(this.node.props.chainAnimation === true)
        .nestedScroll(
          resolveNestedScroll(this.node.props.nestedScroll, this.node.props.insideRefresh === true)
        )
        .onScrollIndex((start: number, end: number, center: number) => {
          if (this.node !== undefined && this.node.props.hasOnScrollIndex === true) {
            this.host.emit(
              this.node.id,
              'onScrollIndex',
              new ArkScrollIndexPayload(start, end, center)
            );
          }
        })
        .onReachStart(() => {
          if (this.node !== undefined && this.node.props.hasOnReachStart === true) {
            this.host.emit(this.node.id, 'onReachStart', true);
          }
        })
        .onReachEnd(() => {
          if (this.node !== undefined && this.node.props.hasOnReachEnd === true) {
            this.host.emit(this.node.id, 'onReachEnd', true);
          }
        })
        .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
        .attributeModifier(
          new ArkNodeModifier<ListAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            true,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.node.type === 'Button') {
        if (this.node.children.length > 0) {
          Button({
            type: resolveButtonType(this.node.props.buttonType),
            stateEffect: this.node.props.stateEffect !== false,
            buttonStyle: resolveButtonStyle(this.node.props.buttonStyle),
            controlSize:
              this.node.props.controlSize === 'small' ? ControlSize.SMALL : ControlSize.NORMAL,
            role: resolveButtonRole(this.node.props.role)
          }) {
            Row({ space: this.node.children.length > 1 ? 6 : 0 }) {
              ForEach(this.node.children, (child: ArkNode) => {
                this.renderContainerChild(child)
              }, (child: ArkNode) => childForEachKey(child))
            }
            .width(this.node.props.buttonType === 'circle' ? '100%' : undefined)
            .height(this.node.props.buttonType === 'circle' ? '100%' : undefined)
            .alignItems(VerticalAlign.Center)
            .justifyContent(FlexAlign.Center)
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          }
          .onClick(() => {
            if (this.node !== undefined) {
              emitButtonClicks(this.node, this.host);
            }
          })
          .attributeModifier(
            new ArkButtonModifier(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              this.node.props.fontSize,
              this.node.props.fontColor,
              this.node.props.fontWeight !== undefined || this.node.props.fontWeightNum !== undefined
                ? parseFontWeight(this.node.props.fontWeight, this.node.props.fontWeightNum)
                : undefined,
              this.isRtl,
              this.node.props.buttonType === 'circle'
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
        } else {
          Button(this.node.props.label !== undefined ? this.node.props.label : '', {
            type: resolveButtonType(this.node.props.buttonType),
            stateEffect: this.node.props.stateEffect !== false,
            buttonStyle: resolveButtonStyle(this.node.props.buttonStyle),
            controlSize:
              this.node.props.controlSize === 'small' ? ControlSize.SMALL : ControlSize.NORMAL,
            role: resolveButtonRole(this.node.props.role)
          })
            .onClick(() => {
              if (this.node !== undefined) {
                emitButtonClicks(this.node, this.host);
              }
            })
            .attributeModifier(
              new ArkButtonModifier(
                this.node.modifiers,
                this.node.id,
                this.host.emit,
                this.node.props.fontSize,
                this.node.props.fontColor,
                this.node.props.fontWeight !== undefined || this.node.props.fontWeightNum !== undefined
                  ? parseFontWeight(this.node.props.fontWeight, this.node.props.fontWeightNum)
                  : undefined,
                this.isRtl,
                this.node.props.buttonType === 'circle'
              )
            )
            .animation(extractArkAnimation(this.node.modifiers))
        }
      } else if (this.node.type === 'Toggle') {
        if (this.node.props.toggleType === 'button') {
          Toggle({ type: ToggleType.Button, isOn: this.node.props.isOn === true }) {
            Row({ space: 4 }) {
              ForEach(this.node.children, (child: ArkNode) => {
                this.renderContainerChild(child)
              }, (child: ArkNode) => childForEachKey(child))
            }
            .padding({ left: 10, right: 10 })
            .alignItems(VerticalAlign.Center)
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          }
          .selectedColor(
            this.node.props.selectedColor !== undefined ? this.node.props.selectedColor : undefined
          )
          .onChange((isOn: boolean) => {
            if (
              this.node !== undefined &&
              this.node.props.hasOnChange === true &&
              isOn !== (this.node.props.isOn === true)
            ) {
              this.host.emit(this.node.id, 'onChange', isOn);
            }
          })
          .attributeModifier(
            new ArkNodeModifier<ToggleAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              false,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
        } else {
          ArkToggleLeafNode({ node: this.node, isRtl: this.isRtl, host: this.host })
        }
      } else if (this.node.type === 'Text') {
        ArkTextNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'SymbolGlyph') {
        ArkSymbolGlyphNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Image') {
        ArkImageNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Divider') {
        ArkDividerNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Blank') {
        Blank(
          this.node.props.minStr !== undefined
            ? this.node.props.minStr
            : (this.node.props.minNum !== undefined ? this.node.props.minNum : 0)
        )
          .color(this.node.props.color !== undefined ? this.node.props.color : Color.Transparent)
          .attributeModifier(
            new ArkNodeModifier<BlankAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              true,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.node.type === 'Checkbox') {
        ArkCheckboxNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Slider') {
        ArkSliderNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'SegmentButton') {
        ArkSegmentButtonNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Select') {
        ArkSelectNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'TextInput') {
        ArkTextInputNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Search') {
        ArkSearchNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Progress') {
        ArkProgressNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'LoadingProgress') {
        ArkLoadingProgressNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Sheet') {
        ArkSheetNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Menu') {
        ArkMenuNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'RNHostView') {
        ArkRNHostNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Flex') {
        ArkFlexNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Grid') {
        ArkGridNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Tabs') {
        ArkTabsNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Swiper') {
        ArkSwiperNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Refresh') {
        ArkRefreshNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Badge') {
        if (this.node.props.badgeText !== undefined) {
          Badge({
            value: this.node.props.badgeText,
            position: resolveBadgePosition(this.node.props.badgePosition),
            style: buildBadgeStyle(this.node)
          }) {
            if (this.node.children.length === 1) {
              ArkNodeView({ nodeId: this.node.children[0].id, host: this.host })
            } else if (this.node.children.length > 1) {
              Column() {
                ForEach(this.node.children, (child: ArkNode) => {
                  this.renderContainerChild(child)
                }, (child: ArkNode) => childForEachKey(child))
              }
            }
          }
          .attributeModifier(
            new ArkNodeModifier<BadgeAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              true,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
        } else {
          Badge({
            count: this.node.props.badgeCount !== undefined ? this.node.props.badgeCount : 0,
            maxCount: this.node.props.badgeMaxCount !== undefined ? this.node.props.badgeMaxCount : 99,
            position: resolveBadgePosition(this.node.props.badgePosition),
            style: buildBadgeStyle(this.node)
          }) {
            if (this.node.children.length === 1) {
              ArkNodeView({ nodeId: this.node.children[0].id, host: this.host })
            } else if (this.node.children.length > 1) {
              Column() {
                ForEach(this.node.children, (child: ArkNode) => {
                  this.renderContainerChild(child)
                }, (child: ArkNode) => childForEachKey(child))
              }
              .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
            }
          }
          .attributeModifier(
            new ArkNodeModifier<BadgeAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              true,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
        }
      } else if (this.node.type === 'Gauge') {
        Stack() {
          ForEach(
            [String(this.node.props.min ?? 0) + ':' + String(this.node.props.max ?? 100)],
            (_rangeKey: string) => {
              if (this.node !== undefined) {
                Gauge({
                  value: this.node.props.value !== undefined ? this.node.props.value : 0,
                  min: this.node.props.min !== undefined ? this.node.props.min : 0,
                  max: this.node.props.max !== undefined ? this.node.props.max : 100
                }) {
                  if (this.node.children.length === 1) {
                    ArkNodeView({ nodeId: this.node.children[0].id, host: this.host })
                  } else if (this.node.children.length > 1) {
                    Column() {
                      ForEach(this.node.children, (child: ArkNode) => {
                        this.renderContainerChild(child)
                      }, (child: ArkNode) => childForEachKey(child))
                    }
                    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
                  }
                }
                .value(this.node.props.value !== undefined ? this.node.props.value : 0)
                .startAngle(this.node.props.startAngle !== undefined ? this.node.props.startAngle : 210)
                .endAngle(this.node.props.endAngle !== undefined ? this.node.props.endAngle : 150)
                .strokeWidth(this.node.props.strokeWidth !== undefined ? this.node.props.strokeWidth : 16)
                .colors(
                  this.node.props.gaugeStops !== undefined && this.node.props.gaugeStops.length > 0
                    ? buildGaugeStops(this.node.props.gaugeStops)
                    : (this.node.props.color !== undefined ? this.node.props.color : '#0a59f7')
                )
                .attributeModifier(
                  new ArkNodeModifier<GaugeAttribute>(
                    this.node.modifiers,
                    this.node.id,
                    this.host.emit,
                    true,
                    true,
                    this.isRtl
                  )
                )
                .animation(extractArkAnimation(this.node.modifiers))
              }
            },
            (rangeKey: string) => rangeKey
          )
        }
      } else if (this.node.type === 'Counter') {
        Counter() {
          if (this.node.children.length === 1) {
            ArkNodeView({ nodeId: this.node.children[0].id, host: this.host })
          } else if (this.node.children.length > 1) {
            Row() {
              ForEach(this.node.children, (child: ArkNode) => {
                this.renderContainerChild(child)
              }, (child: ArkNode) => childForEachKey(child))
            }
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          }
        }
        .enableInc(this.node.props.enableInc !== false)
        .enableDec(this.node.props.enableDec !== false)
        .onInc(() => {
          if (this.node !== undefined && this.node.props.hasOnInc === true) {
            this.host.emit(this.node.id, 'onInc', true);
          }
        })
        .onDec(() => {
          if (this.node !== undefined && this.node.props.hasOnDec === true) {
            this.host.emit(this.node.id, 'onDec', true);
          }
        })
        .attributeModifier(
          new ArkNodeModifier<CounterAttribute>(
            this.node.modifiers,
            this.node.id,
            this.host.emit,
            false,
            true,
            this.isRtl
          )
        )
        .animation(extractArkAnimation(this.node.modifiers))
      } else if (this.node.type === 'Marquee') {
        ArkMarqueeNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'DataPanel') {
        ArkDataPanelNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'QRCode') {
        ArkQRCodeNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'TextArea') {
        ArkTextAreaNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Radio') {
        ArkRadioNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'CheckboxGroup') {
        ArkCheckboxGroupNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Chip') {
        ArkChipNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'ChipGroup') {
        ArkChipGroupNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Rating') {
        ArkRatingNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'TextPicker') {
        ArkTextPickerNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'DatePicker') {
        ArkDatePickerNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'TimePicker') {
        ArkTimePickerNode({ node: this.node, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'CalendarPicker') {
        ArkCalendarPickerNode({ node: this.node, isDark: this.isDark, isRtl: this.isRtl, host: this.host })
      } else if (this.node.type === 'Popup') {
        ArkPopupNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'AlertDialog') {
        ArkAlertDialogNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'ActionSheet') {
        ArkActionSheetNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'CustomDialog') {
        ArkCustomDialogNode({ nodeId: this.node.id, host: this.host })
      } else if (this.node.type === 'Toast') {
        ArkToastNode({ nodeId: this.node.id, host: this.host })
      }
    }
  }
}
