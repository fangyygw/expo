import { common } from '@kit.AbilityKit';
import { window } from '@kit.ArkUI';
import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { emitExpoViewEvent } from '@expo-rnoh/expo-modules-core';
import {
  ArkCommand,
  ArkEventPayload,
  ArkHostBridge,
  ArkLayoutPayload,
  ArkModifierEntry,
  ArkNode
} from './arkui/ArkTypes';
import { ArkControllerStore } from './arkui/ArkControllers';
import { extractModifierId } from './arkui/ArkModifiers';
import { ArkNodeView } from './arkui/ArkNodeRenderer';

function hasNodeLayoutWeight(modifiers: ArkModifierEntry[]): boolean {
  for (let i = 0; i < modifiers.length; i++) {
    if (modifiers[i].type === 'layoutWeight' && modifiers[i].numVal !== undefined) {
      return true;
    }
  }
  return false;
}

function hasNodeExplicitWidth(modifiers: ArkModifierEntry[]): boolean {
  for (let i = 0; i < modifiers.length; i++) {
    const mod = modifiers[i];
    if (mod.type === 'width') {
      return true;
    }
    if (mod.type === 'size' && (mod.widthNum !== undefined || mod.widthStr !== undefined)) {
      return true;
    }
  }
  return false;
}

function hasNodeExplicitHeight(modifiers: ArkModifierEntry[]): boolean {
  for (let i = 0; i < modifiers.length; i++) {
    const mod = modifiers[i];
    if (mod.type === 'height') {
      return true;
    }
    if (mod.type === 'size' && (mod.heightNum !== undefined || mod.heightStr !== undefined)) {
      return true;
    }
  }
  return false;
}

interface ArkHostSurfaceProps {
  treeJson?: string;
  colorScheme?: string;
  layoutDirection?: string;
  matchContentsVertical?: boolean;
  matchContentsHorizontal?: boolean;
  commandJson?: string;
}

@Component
export struct ArkHostSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop @Watch('update') revision: number = 0;

  @Provide('arkHostRevision') hostRevision: number = 0;
  @Provide('arkSlotVersion') slotVersion: number = 0;
  @State private rootId: string = '';
  @State private matchVertical: boolean = false;
  @State private matchHorizontal: boolean = false;
  @State private isRtl: boolean = false;

  private nodeMap: Map<string, ArkNode> = new Map<string, ArkNode>();
  private slotTagMap: Map<string, number> = new Map<string, number>();
  private pendingSlotIds: string[] = [];
  private controllers: ArkControllerStore = new ArkControllerStore();
  private disposed: boolean = false;
  private slotRetryTimer: number = -1;
  private cmdTimer: number = -1;
  private slotRetryCount: number = 0;
  private lastReportedWidth: number = -1;
  private lastReportedHeight: number = -1;
  private lastTreeJson: string = '';
  private revisionListeners: Set<() => void> = new Set<() => void>();
  private slotListeners: Set<() => void> = new Set<() => void>();
  private sheetGeometryListeners: Set<() => void> = new Set<() => void>();
  private bridge?: ArkHostBridge;

  aboutToAppear(): void {
    this.disposed = false;
    this.ensureBridge();
    this.resolveTopAvoidArea();
    this.update();
  }

  private resolveTopAvoidArea(): void {
    try {
      const hostCtx = this.getUIContext().getHostContext() as common.UIAbilityContext;
      if (hostCtx !== undefined && hostCtx !== null) {
        window.getLastWindow(hostCtx).then((win: window.Window) => {
          if (this.disposed) {
            return;
          }
          try {
            const area = win.getWindowAvoidArea(window.AvoidAreaType.TYPE_SYSTEM);
            const topPx = area.topRect.height;
            if (topPx >= 0) {
              const topVp = this.getUIContext().px2vp(topPx);
              if (Number.isFinite(topVp) && topVp >= 0) {
                this.ensureBridge().topAvoidVp = topVp;
              }
            }
          } catch (_error) {
            // Keep default topAvoidVp fallback.
          }
        }).catch(() => {
          // Keep default topAvoidVp fallback.
        });
      }
    } catch (_error) {
      // Keep default topAvoidVp fallback.
    }
  }

  aboutToDisappear(): void {
    this.disposed = true;
    if (this.slotRetryTimer !== -1) {
      clearTimeout(this.slotRetryTimer);
      this.slotRetryTimer = -1;
    }
    if (this.cmdTimer !== -1) {
      clearTimeout(this.cmdTimer);
      this.cmdTimer = -1;
    }
    this.controllers.clear();
    this.nodeMap.clear();
    this.slotTagMap.clear();
    this.revisionListeners.clear();
    this.slotListeners.clear();
    this.sheetGeometryListeners.clear();
  }

  private ensureBridge(): ArkHostBridge {
    if (this.bridge !== undefined) {
      return this.bridge;
    }
    const created: ArkHostBridge = {
      ctx: this.ctx,
      isDark: false,
      isRtl: false,
      isMatchVertical: false,
      hostElemId: 'ark_host_' + String(this.tag),
      topAvoidVp: 38,
      activeSheetTopVp: 0,
      emit: (nodeId: string, event: string, value: Object): void => {
        this.emitArkEvent(nodeId, event, value);
      },
      getNode: (nodeId: string): ArkNode | undefined => {
        return this.nodeMap.get(nodeId);
      },
      defaultFocusId: (nodeId: string): string => {
        return 'ark_' + String(this.tag) + '_' + nodeId;
      },
      getScroller: (nodeId: string): Scroller => {
        return this.controllers.getScroller(nodeId);
      },
      getListScroller: (nodeId: string): ListScroller => {
        return this.controllers.getListScroller(nodeId);
      },
      getTextInputController: (nodeId: string): TextInputController => {
        return this.controllers.getTextInputController(nodeId);
      },
      getTextAreaController: (nodeId: string): TextAreaController => {
        return this.controllers.getTextAreaController(nodeId);
      },
      getSearchController: (nodeId: string): SearchController => {
        return this.controllers.getSearchController(nodeId);
      },
      getTabsController: (nodeId: string): TabsController => {
        return this.controllers.getTabsController(nodeId);
      },
      getSwiperController: (nodeId: string): SwiperController => {
        return this.controllers.getSwiperController(nodeId);
      },
      setFocused: (nodeId: string, focused: boolean): void => {
        this.controllers.setFocused(nodeId, focused);
      },
      getSlotTag: (slotId: string): number => {
        const tag = this.slotTagMap.get(slotId);
        return tag !== undefined ? tag : 0;
      },
      getUIContext: (): UIContext => {
        return this.getUIContext();
      },
      subscribeRevision: (listener: () => void): (() => void) => {
        this.revisionListeners.add(listener);
        return (): void => {
          this.revisionListeners.delete(listener);
        };
      },
      subscribeSlotVersion: (listener: () => void): (() => void) => {
        this.slotListeners.add(listener);
        return (): void => {
          this.slotListeners.delete(listener);
        };
      },
      subscribeSheetGeometry: (listener: () => void): (() => void) => {
        this.sheetGeometryListeners.add(listener);
        return (): void => {
          this.sheetGeometryListeners.delete(listener);
        };
      },
      notifySheetGeometry: (): void => {
        this.sheetGeometryListeners.forEach((listener: () => void) => {
          listener();
        });
      }
    };
    this.bridge = created;
    return created;
  }

  private emitArkEvent(nodeId: string, event: string, value: Object): void {
    if (this.disposed) {
      return;
    }
    emitExpoViewEvent(
      this.ctx,
      this.tag,
      this.viewId,
      'onArkEvent',
      new ArkEventPayload(nodeId, event, value)
    );
  }

  private indexTree(
    node: ArkNode,
    activeIds: Set<string>,
    slots: string[],
    parentAxis: string = '',
    insideRefresh: boolean = false
  ): void {
    // ArkNodeView wraps non-Blank children inside a custom component; when the parent
    // Row/Column/Flex allocates main-axis space via .layoutWeight(...) on ArkNodeView,
    // the inner component must fill 100% along that axis unless an explicit size was given.
    if (node.type !== 'Blank' && hasNodeLayoutWeight(node.modifiers)) {
      if (parentAxis === 'row' && !hasNodeExplicitWidth(node.modifiers)) {
        const fillW: ArkModifierEntry = { type: 'width', widthStr: '100%' };
        node.modifiers.unshift(fillW);
      } else if (parentAxis === 'column' && !hasNodeExplicitHeight(node.modifiers)) {
        const fillH: ArkModifierEntry = { type: 'height', heightStr: '100%' };
        node.modifiers.unshift(fillH);
      }
    }
    if (
      insideRefresh &&
      (node.type === 'List' || node.type === 'Scroll' || node.type === 'Grid')
    ) {
      node.props.insideRefresh = true;
    }
    this.nodeMap.set(node.id, node);
    activeIds.add(node.id);
    if (node.type === 'RNHostView' && node.props.slotId !== undefined && node.props.slotId.length > 0) {
      slots.push(node.props.slotId);
    }
    let childAxis = '';
    if (node.type === 'Row') {
      childAxis = 'row';
    } else if (node.type === 'Column' || node.type === 'HostRoot') {
      childAxis = 'column';
    } else if (node.type === 'Flex') {
      const dir = node.props.flexDirection;
      childAxis = dir === 'column' || dir === 'columnReverse' ? 'column' : 'row';
    }
    const nextInsideRefresh = insideRefresh || node.type === 'Refresh';
    for (let i = 0; i < node.children.length; i++) {
      this.indexTree(node.children[i], activeIds, slots, childAxis, nextInsideRefresh);
    }
    if (node.extraChildren !== undefined) {
      for (let i = 0; i < node.extraChildren.length; i++) {
        this.indexTree(node.extraChildren[i], activeIds, slots, '', false);
      }
    }
    if (node.headerNode !== undefined) {
      this.indexTree(node.headerNode, activeIds, slots, '', false);
    }
    if (node.footerNode !== undefined) {
      this.indexTree(node.footerNode, activeIds, slots, '', false);
    }
  }

  private resolveSlots(): void {
    let missing = false;
    let changed = false;
    for (let i = 0; i < this.pendingSlotIds.length; i++) {
      const slotId = this.pendingSlotIds[i];
      const descriptor = this.ctx.descriptorRegistry.findDescriptorById(slotId);
      const tag = descriptor && descriptor.tag > 0 ? descriptor.tag : 0;
      const prev = this.slotTagMap.get(slotId);
      if (tag > 0) {
        if (prev !== tag) {
          this.slotTagMap.set(slotId, tag);
          changed = true;
        }
      } else {
        missing = true;
      }
    }
    if (changed) {
      this.slotVersion += 1;
      this.slotListeners.forEach((listener: () => void) => {
        listener();
      });
    }
    if (missing) {
      this.scheduleSlotRetry();
    } else {
      this.slotRetryCount = 0;
    }
  }

  private scheduleSlotRetry(): void {
    if (this.slotRetryTimer !== -1 || this.slotRetryCount >= 30) {
      return;
    }
    this.slotRetryCount += 1;
    this.slotRetryTimer = setTimeout(() => {
      this.slotRetryTimer = -1;
      if (!this.disposed) {
        this.resolveSlots();
      }
    }, 16);
  }

  private runCommandList(cmds: ArkCommand[]): void {
    if (this.disposed) {
      return;
    }
    const bridge = this.ensureBridge();
    const uiCtx = this.getUIContext();
    for (let i = 0; i < cmds.length; i++) {
      const cmd = cmds[i];
      if (cmd === undefined || cmd === null || typeof cmd.seq !== 'number') {
        continue;
      }
      const targetNode = this.nodeMap.get(cmd.nodeId);
      const fallbackId = bridge.defaultFocusId(cmd.nodeId);
      const resolvedFocusKey =
        targetNode !== undefined
          ? extractModifierId(targetNode.modifiers, fallbackId)
          : fallbackId;
      this.controllers.execute(
        cmd,
        uiCtx,
        (nodeId: string, event: string, value: Object) => {
          this.emitArkEvent(nodeId, event, value);
        },
        resolvedFocusKey
      );
    }
  }

  private update(): void {
    const options = this.props as ArkHostSurfaceProps;
    const bridge = this.ensureBridge();
    const isDark = options.colorScheme === 'dark';
    const themeChanged = bridge.isDark !== isDark;
    bridge.isDark = isDark;

    const nextMatchV = options.matchContentsVertical === true;
    const nextMatchH = options.matchContentsHorizontal === true;
    const nextRtl = options.layoutDirection === 'rtl';
    const dirChanged = bridge.isRtl !== nextRtl;
    bridge.isRtl = nextRtl;
    bridge.isMatchVertical = nextMatchV;
    if (this.matchVertical !== nextMatchV) this.matchVertical = nextMatchV;
    if (this.matchHorizontal !== nextMatchH) this.matchHorizontal = nextMatchH;
    if (this.isRtl !== nextRtl) this.isRtl = nextRtl;

    const rawTree = typeof options.treeJson === 'string' ? options.treeJson : '';
    let treeChanged = false;
    if (rawTree.length > 0 && rawTree !== this.lastTreeJson) {
      try {
        const parsed = JSON.parse(rawTree) as ArkNode;
        if (parsed !== undefined && parsed !== null && typeof parsed.id === 'string') {
          this.lastTreeJson = rawTree;
          this.nodeMap.clear();
          const activeIds = new Set<string>();
          const slots: string[] = [];
          this.indexTree(parsed, activeIds, slots);
          this.controllers.prune(activeIds);
          const activeSlots = new Set<string>(slots);
          this.slotTagMap.forEach((_val: number, key: string) => {
            if (!activeSlots.has(key)) {
              this.slotTagMap.delete(key);
            }
          });
          this.pendingSlotIds = slots;
          this.slotRetryCount = 0;
          this.rootId = parsed.id;
          treeChanged = true;
          if (slots.length > 0) {
            this.resolveSlots();
          }
        }
      } catch (_error) {
        // Keep last valid tree on malformed JSON.
      }
    }

    if (treeChanged || themeChanged || dirChanged) {
      this.hostRevision += 1;
      this.revisionListeners.forEach((listener: () => void) => {
        listener();
      });
    }

    const rawCmd = typeof options.commandJson === 'string' ? options.commandJson : '';
    if (rawCmd.length > 0) {
      try {
        const parsed = JSON.parse(rawCmd) as Object;
        const cmds: ArkCommand[] = [];
        if (Array.isArray(parsed)) {
          const arr = parsed as ArkCommand[];
          for (let i = 0; i < arr.length; i++) {
            cmds.push(arr[i]);
          }
        } else if (parsed !== undefined && parsed !== null) {
          cmds.push(parsed as ArkCommand);
        }
        if (cmds.length > 0) {
          if (treeChanged) {
            if (this.cmdTimer !== -1) {
              clearTimeout(this.cmdTimer);
            }
            this.cmdTimer = setTimeout(() => {
              this.cmdTimer = -1;
              this.runCommandList(cmds);
            }, 0);
          } else {
            this.runCommandList(cmds);
          }
        }
      } catch (_error) {
        // Ignore invalid command payloads.
      }
    }
  }

  private handleAreaChange(newArea: Area): void {
    const w = typeof newArea.width === 'number' && Number.isFinite(newArea.width) ? newArea.width : 0;
    const h = typeof newArea.height === 'number' && Number.isFinite(newArea.height) ? newArea.height : 0;
    if (w <= 0 && h <= 0 && this.lastReportedWidth <= 0 && this.lastReportedHeight <= 0) {
      return;
    }
    if (
      Math.abs(w - this.lastReportedWidth) >= 0.5 ||
      Math.abs(h - this.lastReportedHeight) >= 0.5
    ) {
      this.lastReportedWidth = w;
      this.lastReportedHeight = h;
      emitExpoViewEvent(
        this.ctx,
        this.tag,
        this.viewId,
        'onLayoutContent',
        new ArkLayoutPayload(w, h)
      );
    }
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      if (this.rootId.length > 0 && this.bridge !== undefined) {
        if (this.matchVertical && this.matchHorizontal) {
          Scroll() {
            Scroll() {
              Column() {
                ForEach([this.rootId], (id: string) => {
                  ArkNodeView({ nodeId: id, host: this.bridge! })
                }, (id: string) => id)
              }
              .alignItems(HorizontalAlign.Start)
              .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
              .onAreaChange((_oldArea: Area, newArea: Area) => {
                this.handleAreaChange(newArea);
              })
            }
            .scrollable(ScrollDirection.Horizontal)
            .scrollBar(BarState.Off)
            .edgeEffect(EdgeEffect.None)
            .enableScrollInteraction(false)
            .align(Alignment.TopStart)
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
            .width('100%')
          }
          .scrollable(ScrollDirection.Vertical)
          .scrollBar(BarState.Off)
          .edgeEffect(EdgeEffect.None)
          .enableScrollInteraction(false)
          .align(Alignment.TopStart)
          .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          .width('100%')
          .height('100%')
        } else if (this.matchVertical || this.matchHorizontal) {
          Scroll() {
            Column() {
              ForEach([this.rootId], (id: string) => {
                ArkNodeView({ nodeId: id, host: this.bridge! })
              }, (id: string) => id)
            }
            .alignItems(HorizontalAlign.Start)
            .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
            .width(this.matchHorizontal ? undefined : '100%')
            .onAreaChange((_oldArea: Area, newArea: Area) => {
              this.handleAreaChange(newArea);
            })
          }
          .scrollable(this.matchHorizontal ? ScrollDirection.Horizontal : ScrollDirection.Vertical)
          .scrollBar(BarState.Off)
          .edgeEffect(EdgeEffect.None)
          .enableScrollInteraction(false)
          .align(Alignment.TopStart)
          .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          .width('100%')
          .height('100%')
        } else {
          Column() {
            ForEach([this.rootId], (id: string) => {
              ArkNodeView({ nodeId: id, host: this.bridge! })
            }, (id: string) => id)
          }
          .alignItems(HorizontalAlign.Start)
          .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
          .width('100%')
          .height('100%')
          .onAreaChange((_oldArea: Area, newArea: Area) => {
            this.handleAreaChange(newArea);
          })
        }
      }
    }
    .id('ark_host_' + String(this.tag))
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
    .width('100%')
    .height('100%')
  }
}
