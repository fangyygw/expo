import { common } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';
import { util } from '@kit.ArkTS';
import { window } from '@kit.ArkUI';
import { pasteboard } from '@kit.BasicServicesKit';
import { RNOHCoreContext } from '@rnoh/react-native-openharmony';

const FAB_WIDTH: number = 72;
const FAB_HEIGHT: number = 82;
const FAB_EDGE_MARGIN: number = 6;
const FAB_LABEL_DISMISS_MS: number = 10000;
const FAB_IDLE_TIMEOUT_MS: number = 5000;
const COPY_RESET_MS: number = 1500;
const FAB_PREFS_NAME: string = 'expo-dev-menu-fab';
const DEV_MENU_PREFS_NAME: string = 'expo-dev-menu';
const OPEN_EXPO_DEV_MENU_TITLE: string = 'Open Expo Dev Menu';

interface DevMenuCustomItem {
  name: string;
  shouldCollapse?: boolean;
}

interface RawAppConfig {
  name?: string;
  version?: string;
  sdkVersion?: string;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) {
    return min;
  }
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

function extractServerHost(url: string): string {
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed === 'embedded') {
    return '';
  }
  const match = new RegExp('^(https?://[^/?#]+)').exec(trimmed);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
}

@Component
export struct DevMenuOverlay {
  public splashIcon: Resource | undefined = undefined;
  public bundleUrl: string = '';
  public canGoHome: boolean = false;
  public onGoHome: () => void = () => {};
  public onEmitCustomItem: (name: string) => void = () => {};
  public onShowRNMenu: () => void = () => {};
  public onDismissLegacyMenu: () => void = () => {};
  @Prop @Watch('onBoundsChanged') containerWidth: number = 360;
  @Prop @Watch('onBoundsChanged') containerHeight: number = 780;
  @Prop @Watch('onExternalSheetStateChanged') legacyMenuItems: string[] | null = null;

  @StorageLink('ExpoDevMenuShowFab') private showFab: boolean = true;
  @StorageLink('ExpoDevMenuOpen') @Watch('onExternalSheetStateChanged') private isMenuOpen: boolean = false;
  @StorageLink('ExpoDevMenuCustomItemsJson') private customItemsJson: string = '[]';

  @State private appName: string = 'Expo App';
  @State private appVersion: string = '1.0.0';
  @State private sdkVersion: string = '57.0.0';
  @State private topInset: number = 44;
  @State private bottomInset: number = 24;
  @State private fabX: number = 282;
  @State private fabY: number = 52;
  @State private isPressed: boolean = false;
  @State private isDragging: boolean = false;
  @State private showFabLabel: boolean = true;
  @State private isFabIdle: boolean = false;
  @State private copiedHost: boolean = false;
  @State private sheetVisible: boolean = false;
  @State private isSheetClosing: boolean = false;

  private isHostMounted: boolean = false;

  private hasStoredPosition: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;
  private labelTimer: number = -1;
  private idleTimer: number = -1;
  private copyTimer: number = -1;
  private menuItemUnsubscribe: (() => void) | null = null;

  private getHostContext(): common.UIAbilityContext | null {
    const ctx = this.getUIContext().getHostContext();
    if (!ctx) {
      return null;
    }
    return ctx as common.UIAbilityContext;
  }

  private getRNOHContext(): RNOHCoreContext | undefined {
    return AppStorage.get<RNOHCoreContext>('RNOHCoreContext');
  }

  private isSheetOpen(): boolean {
    return this.isMenuOpen || this.legacyMenuItems !== null;
  }

  private getDisplayHostUrl(): string {
    const host = extractServerHost(this.bundleUrl);
    return host.length > 0 ? host : 'Embedded bundle';
  }

  private getCustomItems(): DevMenuCustomItem[] {
    try {
      const parsed = JSON.parse(this.customItemsJson) as DevMenuCustomItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (_error) {
      // Fallback to legacy menu item list below.
    }
    if (this.legacyMenuItems !== null && this.legacyMenuItems.length > 0) {
      return this.legacyMenuItems.map((name: string): DevMenuCustomItem => {
        return { name: name, shouldCollapse: true };
      });
    }
    return [];
  }

  private loadAppConfig(hostContext: common.UIAbilityContext): void {
    try {
      const bytes = hostContext.resourceManager.getRawFileContentSync('app.config');
      const raw = util.TextDecoder.create('utf-8').decodeToString(bytes);
      const config = JSON.parse(raw) as RawAppConfig;
      if (typeof config.name === 'string' && config.name.length > 0) {
        this.appName = config.name;
      }
      if (typeof config.version === 'string' && config.version.length > 0) {
        this.appVersion = config.version;
      }
      if (typeof config.sdkVersion === 'string' && config.sdkVersion.length > 0) {
        this.sdkVersion = config.sdkVersion;
      }
    } catch (_error) {
      // Keep default values when app.config is absent or malformed.
    }
  }

  private loadSafeAreaAndPosition(hostContext: common.UIAbilityContext): void {
    try {
      const fabPrefs = preferences.getPreferencesSync(hostContext, { name: FAB_PREFS_NAME });
      const hasPos = fabPrefs.getSync('hasPos', false) as boolean;
      if (hasPos) {
        this.hasStoredPosition = true;
        this.fabX = fabPrefs.getSync('posX', this.defaultFabX()) as number;
        this.fabY = fabPrefs.getSync('posY', this.topInset + 8) as number;
      } else {
        this.fabX = this.defaultFabX();
        this.fabY = this.topInset + 8;
      }
    } catch (_error) {
      this.fabX = this.defaultFabX();
      this.fabY = this.topInset + 8;
    }

    try {
      const menuPrefs = preferences.getPreferencesSync(hostContext, { name: DEV_MENU_PREFS_NAME });
      const savedShowFab = menuPrefs.getSync('showFloatingActionButton', true) as boolean;
      AppStorage.setOrCreate<boolean>('ExpoDevMenuShowFab', savedShowFab);
    } catch (_error) {
      // Keep default FAB visibility.
    }

    window.getLastWindow(hostContext).then((win: window.Window) => {
      try {
        const uiContext = this.getUIContext();
        const sysArea = win.getWindowAvoidArea(window.AvoidAreaType.TYPE_SYSTEM);
        const navArea = win.getWindowAvoidArea(window.AvoidAreaType.TYPE_NAVIGATION_INDICATOR);
        const topVp = uiContext.px2vp(sysArea.topRect.height);
        const bottomVp = Math.max(
          uiContext.px2vp(sysArea.bottomRect.height),
          uiContext.px2vp(navArea.bottomRect.height)
        );
        if (topVp > 0) {
          this.topInset = topVp;
        }
        if (bottomVp >= 0) {
          this.bottomInset = bottomVp;
        }
        this.onBoundsChanged();
      } catch (_innerError) {
        // Ignore avoid-area lookup failures.
      }
    }).catch(() => {
      // Ignore window lookup failures.
    });
  }

  private defaultFabX(): number {
    return Math.max(FAB_EDGE_MARGIN, this.containerWidth - FAB_WIDTH - FAB_EDGE_MARGIN);
  }

  private onBoundsChanged(): void {
    const minY = this.topInset + 4;
    const maxY = this.containerHeight - FAB_HEIGHT - this.bottomInset - 4;
    if (this.hasStoredPosition) {
      const snapLeft = (this.fabX + FAB_WIDTH / 2) < (this.containerWidth / 2);
      this.fabX = snapLeft ? FAB_EDGE_MARGIN : this.defaultFabX();
      this.fabY = clamp(this.fabY, minY, maxY);
    } else {
      this.fabX = this.defaultFabX();
      this.fabY = clamp(this.topInset + 8, minY, maxY);
    }
  }

  private saveFabPosition(x: number, y: number): void {
    this.hasStoredPosition = true;
    const hostContext = this.getHostContext();
    if (!hostContext) {
      return;
    }
    try {
      const fabPrefs = preferences.getPreferencesSync(hostContext, { name: FAB_PREFS_NAME });
      fabPrefs.putSync('hasPos', true);
      fabPrefs.putSync('posX', x);
      fabPrefs.putSync('posY', y);
      fabPrefs.flush().catch(() => {});
    } catch (_error) {
      // Ignore persistence failures.
    }
  }

  private setShowFabPreference(enabled: boolean): void {
    this.showFab = enabled;
    AppStorage.setOrCreate<boolean>('ExpoDevMenuShowFab', enabled);
    const hostContext = this.getHostContext();
    if (!hostContext) {
      return;
    }
    try {
      const menuPrefs = preferences.getPreferencesSync(hostContext, { name: DEV_MENU_PREFS_NAME });
      menuPrefs.putSync('showFloatingActionButton', enabled);
      menuPrefs.flush().catch(() => {});
    } catch (_error) {
      // Ignore persistence failures.
    }
  }

  private resetIdleTimer(): void {
    if (this.idleTimer !== -1) {
      clearTimeout(this.idleTimer);
      this.idleTimer = -1;
    }
    if (this.isFabIdle) {
      this.getUIContext().animateTo({ duration: 300, curve: Curve.EaseInOut }, () => {
        this.isFabIdle = false;
      });
    }
    this.idleTimer = setTimeout(() => {
      this.idleTimer = -1;
      if (!this.isPressed && !this.isDragging && !this.sheetVisible && !this.isSheetOpen()) {
        this.getUIContext().animateTo({ duration: 300, curve: Curve.EaseInOut }, () => {
          this.isFabIdle = true;
        });
      }
    }, FAB_IDLE_TIMEOUT_MS);
  }

  private registerRNMenuShortcut(): void {
    const rnoh = this.getRNOHContext();
    if (!rnoh) {
      return;
    }
    if (AppStorage.get<boolean>('ExpoDevMenuRNItemAdded') !== true) {
      rnoh.devMenu.addMenuItem(OPEN_EXPO_DEV_MENU_TITLE);
      AppStorage.setOrCreate<boolean>('ExpoDevMenuRNItemAdded', true);
    }
    this.menuItemUnsubscribe = rnoh.devToolsController.eventEmitter.subscribe(
      'DID_PRESS_MENU_ITEM',
      (item) => {
        if (item.title === OPEN_EXPO_DEV_MENU_TITLE) {
          this.openMenu();
        }
      }
    );
  }

  private onExternalSheetStateChanged(): void {
    this.syncSheetVisibility();
  }

  private syncSheetVisibility(): void {
    if (this.isSheetOpen()) {
      if (this.isHostMounted && !this.sheetVisible) {
        if (this.idleTimer !== -1) {
          clearTimeout(this.idleTimer);
          this.idleTimer = -1;
        }
        this.isFabIdle = false;
        this.isPressed = false;
        this.isDragging = false;
        this.isSheetClosing = false;
        this.sheetVisible = true;
      }
    } else if (this.sheetVisible) {
      this.isSheetClosing = true;
      this.sheetVisible = false;
    }
  }

  private openMenu(): void {
    if (this.idleTimer !== -1) {
      clearTimeout(this.idleTimer);
      this.idleTimer = -1;
    }
    this.isFabIdle = false;
    this.isPressed = false;
    this.isDragging = false;
    this.isSheetClosing = false;
    this.isMenuOpen = true;
    AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', true);
    if (this.isHostMounted) {
      this.sheetVisible = true;
    }
  }

  private closeMenu(): void {
    this.isMenuOpen = false;
    AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);
    this.onDismissLegacyMenu();
    if (this.sheetVisible) {
      this.isSheetClosing = true;
      this.sheetVisible = false;
    } else {
      this.isSheetClosing = false;
      this.resetIdleTimer();
    }
  }

  private handleSheetDisappear(): void {
    this.isSheetClosing = false;
    if (this.sheetVisible) {
      this.sheetVisible = false;
    }
    if (this.isMenuOpen) {
      this.isMenuOpen = false;
    }
    if (AppStorage.get<boolean>('ExpoDevMenuOpen') === true) {
      AppStorage.setOrCreate<boolean>('ExpoDevMenuOpen', false);
    }
    this.onDismissLegacyMenu();
    this.resetIdleTimer();
  }

  private copyHostUrl(): void {
    const host = extractServerHost(this.bundleUrl);
    if (host.length === 0) {
      return;
    }
    try {
      const board = pasteboard.getSystemPasteboard();
      const data = pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, host);
      board.setData(data).then(() => {
        this.copiedHost = true;
        if (this.copyTimer !== -1) {
          clearTimeout(this.copyTimer);
        }
        this.copyTimer = setTimeout(() => {
          this.copyTimer = -1;
          this.copiedHost = false;
        }, COPY_RESET_MS);
      }).catch(() => {});
    } catch (_error) {
      // Ignore clipboard failures.
    }
  }

  aboutToAppear(): void {
    const hostContext = this.getHostContext();
    if (hostContext) {
      this.loadAppConfig(hostContext);
      this.loadSafeAreaAndPosition(hostContext);
    }
    this.registerRNMenuShortcut();
    this.resetIdleTimer();
    this.labelTimer = setTimeout(() => {
      this.labelTimer = -1;
      this.getUIContext().animateTo({ duration: 280, curve: Curve.EaseOut }, () => {
        this.showFabLabel = false;
      });
    }, FAB_LABEL_DISMISS_MS);
  }

  aboutToDisappear(): void {
    this.isHostMounted = false;
    if (this.sheetVisible) {
      this.sheetVisible = false;
    }
    if (this.labelTimer !== -1) {
      clearTimeout(this.labelTimer);
      this.labelTimer = -1;
    }
    if (this.idleTimer !== -1) {
      clearTimeout(this.idleTimer);
      this.idleTimer = -1;
    }
    if (this.copyTimer !== -1) {
      clearTimeout(this.copyTimer);
      this.copyTimer = -1;
    }
    if (this.menuItemUnsubscribe !== null) {
      this.menuItemUnsubscribe();
      this.menuItemUnsubscribe = null;
    }
  }

  @Builder
  private actionRow(symbol: Resource, title: string, onTap: () => void) {
    Row({ space: 12 }) {
      SymbolGlyph(symbol)
        .fontSize(18)
        .fontColor(['#6E6E73'])
      Text(title)
        .fontSize(15)
        .fontColor('#1C1C1E')
        .layoutWeight(1)
    }
    .width('100%')
    .padding({ left: 16, right: 16, top: 14, bottom: 14 })
    .onClick(onTap)
  }

  @Builder
  private infoRow(label: string, value: string) {
    Row() {
      Text(label)
        .fontSize(15)
        .fontColor('#1C1C1E')
        .layoutWeight(1)
      Text(value)
        .fontSize(15)
        .fontColor('#8E8E93')
    }
    .width('100%')
    .padding({ left: 16, right: 16, top: 13, bottom: 13 })
  }

  @Builder
  private fabButton() {
    Column({ space: 6 }) {
      Stack({ alignContent: Alignment.Center }) {
        Stack({ alignContent: Alignment.Center }) {
          SymbolGlyph($r('sys.symbol.gearshape_fill'))
            .fontSize(26)
            .fontColor([Color.White])
        }
        .width(44)
        .height(44)
        .borderRadius(22)
        .backgroundColor(this.isFabIdle ? '#8E8E93' : '#007AFF')
        .shadow({ radius: 8, color: '#40000000', offsetX: 0, offsetY: 4 })
      }
      .width(52)
      .height(52)
      .borderRadius(26)
      .border({ width: 4, color: this.isFabIdle ? '#4D8E8E93' : '#4D007AFF' })

      if (this.showFabLabel) {
        Text('Tools')
          .fontSize(11)
          .fontWeight(FontWeight.Medium)
          .fontColor('#6E6E73')
          .padding({ left: 9, right: 9, top: 3, bottom: 3 })
          .borderRadius(10)
          .backgroundColor('#F2FFFFFF')
          .shadow({ radius: 6, color: '#24000000', offsetX: 0, offsetY: 2 })
      }
    }
    .width(FAB_WIDTH)
    .alignItems(HorizontalAlign.Center)
    .scale({ x: this.isPressed ? 0.9 : 1.0, y: this.isPressed ? 0.9 : 1.0 })
    .grayscale(this.isFabIdle ? 1.0 : 0.0)
    .opacity(this.isFabIdle ? 0.5 : 1.0)
    .position({ x: this.fabX, y: this.fabY })
    .onTouch((event: TouchEvent) => {
      if (event.type === TouchType.Down) {
        this.isPressed = true;
        this.resetIdleTimer();
      } else if (event.type === TouchType.Up || event.type === TouchType.Cancel) {
        this.isPressed = false;
        if (!this.isDragging) {
          this.resetIdleTimer();
        }
      }
    })
    .onClick(() => {
      if (!this.isDragging) {
        this.openMenu();
      }
    })
    .gesture(
      PanGesture({ distance: 5 })
        .onActionStart(() => {
          this.isDragging = true;
          this.isPressed = false;
          this.dragStartX = this.fabX;
          this.dragStartY = this.fabY;
          this.resetIdleTimer();
        })
        .onActionUpdate((event: GestureEvent) => {
          this.fabX = this.dragStartX + event.offsetX;
          this.fabY = this.dragStartY + event.offsetY;
        })
        .onActionEnd(() => {
          const snapLeft = (this.fabX + FAB_WIDTH / 2) < (this.containerWidth / 2);
          const targetX = snapLeft ? FAB_EDGE_MARGIN : this.defaultFabX();
          const minY = this.topInset + 4;
          const maxY = this.containerHeight - FAB_HEIGHT - this.bottomInset - 4;
          const targetY = clamp(this.fabY, minY, maxY);
          this.getUIContext().animateTo({ duration: 240, curve: Curve.FastOutSlowIn }, () => {
            this.fabX = targetX;
            this.fabY = targetY;
          });
          this.saveFabPosition(targetX, targetY);
          this.isDragging = false;
          this.resetIdleTimer();
        })
    )
  }

  @Builder
  private sheetContent() {
    Column() {
      Row({ space: 12 }) {
          if (this.splashIcon) {
            Image(this.splashIcon)
              .width(38)
              .height(38)
              .borderRadius(10)
              .objectFit(ImageFit.Cover)
          }
          Column({ space: 2 }) {
            Text(this.appName)
              .fontSize(17)
              .fontWeight(FontWeight.Bold)
              .fontColor('#1C1C1E')
              .maxLines(1)
              .textOverflow({ overflow: TextOverflow.Ellipsis })
            Text('Version ' + this.appVersion + ' · SDK ' + this.sdkVersion)
              .fontSize(12)
              .fontColor('#8E8E93')
              .maxLines(1)
          }
          .layoutWeight(1)
          .alignItems(HorizontalAlign.Start)

          Stack({ alignContent: Alignment.Center }) {
            SymbolGlyph($r('sys.symbol.xmark'))
              .fontSize(14)
              .fontColor(['#6E6E73'])
          }
          .width(34)
          .height(34)
          .borderRadius(17)
          .backgroundColor('#E5E5EA')
          .onClick(() => {
            this.closeMenu();
          })
        }
        .width('100%')
        .padding({ left: 16, right: 16, top: 8, bottom: 12 })

        Scroll() {
          Column({ space: 18 }) {
            Row({ space: 10 }) {
              Column({ space: 8 }) {
                SymbolGlyph($r('sys.symbol.arrow_clockwise'))
                  .fontSize(20)
                  .fontColor(['#1C1C1E'])
                Text('Reload')
                  .fontSize(14)
                  .fontWeight(FontWeight.Medium)
                  .fontColor('#1C1C1E')
              }
              .layoutWeight(1)
              .padding({ top: 16, bottom: 16 })
              .borderRadius(16)
              .backgroundColor(Color.White)
              .onClick(() => {
                this.closeMenu();
                this.getRNOHContext()?.devToolsController.reload(undefined);
              })

              if (this.canGoHome) {
                Column({ space: 8 }) {
                  SymbolGlyph($r('sys.symbol.house_fill'))
                    .fontSize(20)
                    .fontColor(['#1C1C1E'])
                  Text('Go home')
                    .fontSize(14)
                    .fontWeight(FontWeight.Medium)
                    .fontColor('#1C1C1E')
                }
                .layoutWeight(1)
                .padding({ top: 16, bottom: 16 })
                .borderRadius(16)
                .backgroundColor(Color.White)
                .onClick(() => {
                  this.closeMenu();
                  this.onGoHome();
                })
              }
            }
            .width('100%')

            if (this.getCustomItems().length > 0) {
              Column({ space: 8 }) {
                Text('CUSTOM')
                  .fontSize(12)
                  .fontWeight(FontWeight.Medium)
                  .fontColor('#6E6E73')
                  .width('100%')
                  .padding({ left: 4 })

                Column() {
                  ForEach(this.getCustomItems(), (item: DevMenuCustomItem, index: number) => {
                    Column() {
                      if (index > 0) {
                        Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 16 })
                      }
                      this.actionRow($r('sys.symbol.chevron_right'), item.name, () => {
                        this.onEmitCustomItem(item.name);
                        if (item.shouldCollapse !== false) {
                          this.closeMenu();
                        }
                      })
                    }
                  }, (item: DevMenuCustomItem) => item.name)
                }
                .width('100%')
                .backgroundColor(Color.White)
                .borderRadius(16)
              }
              .width('100%')
            }

            Column({ space: 8 }) {
              Text('TOOLS')
                .fontSize(12)
                .fontWeight(FontWeight.Medium)
                .fontColor('#6E6E73')
                .width('100%')
                .padding({ left: 4 })

              Column() {
                this.actionRow($r('sys.symbol.bolt'), 'Toggle performance monitor', () => {
                  this.closeMenu();
                  this.getRNOHContext()?.devToolsController.togglePerfMonitor();
                })
                Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 46 })
                this.actionRow($r('sys.symbol.viewfinder_square'), 'Toggle element inspector', () => {
                  this.closeMenu();
                  this.getRNOHContext()?.devToolsController.toggleElementInspector();
                })
                Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 46 })
                this.actionRow($r('sys.symbol.code'), 'Open DevTools', () => {
                  this.closeMenu();
                  this.getRNOHContext()?.devToolsController.openDebugger();
                })
                Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 46 })
                this.actionRow($r('sys.symbol.gearshape'), 'Open React Native dev menu', () => {
                  this.closeMenu();
                  this.onShowRNMenu();
                })
                Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 46 })
                Row({ space: 12 }) {
                  SymbolGlyph($r('sys.symbol.hand_tap'))
                    .fontSize(18)
                    .fontColor(['#6E6E73'])
                  Text('Tools button')
                    .fontSize(15)
                    .fontColor('#1C1C1E')
                    .layoutWeight(1)
                  Toggle({ type: ToggleType.Switch, isOn: this.showFab })
                    .selectedColor('#34C759')
                    .onChange((isOn: boolean) => {
                      if (isOn !== this.showFab) {
                        this.setShowFabPreference(isOn);
                      }
                    })
                }
                .width('100%')
                .padding({ left: 16, right: 16, top: 8, bottom: 8 })
              }
              .width('100%')
              .backgroundColor(Color.White)
              .borderRadius(16)
            }
            .width('100%')

            Row({ space: 10 }) {
              SymbolGlyph($r('sys.symbol.info_circle'))
                .fontSize(18)
                .fontColor(['#6E6E73'])
              Text('Debugging not working? Try manually reloading first.')
                .fontSize(13)
                .fontColor('#6E6E73')
                .layoutWeight(1)
            }
            .width('100%')
            .padding({ left: 14, right: 14, top: 12, bottom: 12 })
            .borderRadius(14)
            .backgroundColor('#E5E5EA')

            Column({ space: 8 }) {
              Text('DEVELOPMENT SERVER')
                .fontSize(12)
                .fontWeight(FontWeight.Medium)
                .fontColor('#6E6E73')
                .width('100%')
                .padding({ left: 4 })

              Row({ space: 10 }) {
                SymbolGlyph($r('sys.symbol.doc_text'))
                  .fontSize(18)
                  .fontColor(['#6E6E73'])
                Text(this.getDisplayHostUrl())
                  .fontSize(14)
                  .fontColor('#1C1C1E')
                  .layoutWeight(1)
                  .maxLines(1)
                  .textOverflow({ overflow: TextOverflow.Ellipsis })
                if (extractServerHost(this.bundleUrl).length > 0) {
                  Text(this.copiedHost ? 'Copied' : 'Copy')
                    .fontSize(13)
                    .fontWeight(FontWeight.Medium)
                    .fontColor(this.copiedHost ? '#34C759' : '#007AFF')
                    .padding({ left: 10, right: 10, top: 5, bottom: 5 })
                    .borderRadius(10)
                    .backgroundColor('#F2F2F7')
                    .onClick(() => {
                      this.copyHostUrl();
                    })
                }
              }
              .width('100%')
              .padding({ left: 16, right: 16, top: 12, bottom: 12 })
              .borderRadius(16)
              .backgroundColor(Color.White)
            }
            .width('100%')

            Column({ space: 8 }) {
              Text('SYSTEM')
                .fontSize(12)
                .fontWeight(FontWeight.Medium)
                .fontColor('#6E6E73')
                .width('100%')
                .padding({ left: 4 })

              Column() {
                this.infoRow('Version', this.appVersion)
                Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 16 })
                this.infoRow('SDK Version', this.sdkVersion)
                Divider().strokeWidth(0.5).color('#E5E5EA').margin({ left: 16 })
                this.infoRow('JS Engine', 'Hermes')
              }
              .width('100%')
              .backgroundColor(Color.White)
              .borderRadius(16)
            }
            .width('100%')
          }
          .width('100%')
          .padding({ left: 16, right: 16, bottom: this.bottomInset + 20 })
        }
        .width('100%')
        .layoutWeight(1)
        .scrollBar(BarState.Off)
        .edgeEffect(EdgeEffect.Spring)
    }
    .width('100%')
    .height('100%')
  }

  build() {
    Stack() {
      Column()
        .width(0)
        .height(0)
        .onAppear(() => {
          this.isHostMounted = true;
          this.syncSheetVisibility();
        })
        .bindSheet($$this.sheetVisible, this.sheetContent(), {
          detents: [SheetSize.MEDIUM, SheetSize.LARGE],
          preferType: SheetType.BOTTOM,
          dragBar: true,
          showClose: false,
          backgroundColor: '#F2F2F7',
          maskColor: '#66000000',
          scrollSizeMode: ScrollSizeMode.CONTINUOUS,
          mode: SheetMode.OVERLAY,
          onDisappear: () => {
            this.handleSheetDisappear();
          }
        })

      if (this.showFab && !this.sheetVisible && !this.isSheetOpen() && !this.isSheetClosing) {
        this.fabButton()
      }
    }
    .width('100%')
    .height('100%')
    .hitTestBehavior(HitTestMode.Transparent)
  }
}
