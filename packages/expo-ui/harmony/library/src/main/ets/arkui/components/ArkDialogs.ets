import { ComponentContent, promptAction } from '@kit.ArkUI';
import {
  ArkActionSheetItem,
  ArkHostBridge,
  ArkNode
} from '../ArkTypes';

function resolveDialogAlignment(value?: string): DialogAlignment {
  if (value === 'top') return DialogAlignment.Top;
  if (value === 'bottom') return DialogAlignment.Bottom;
  if (value === 'center') return DialogAlignment.Center;
  return DialogAlignment.Default;
}

function resolveActionSheetAlignment(value?: string): DialogAlignment {
  if (value === 'top') return DialogAlignment.Top;
  if (value === 'center') return DialogAlignment.Center;
  return DialogAlignment.Bottom;
}

@Component
export struct ArkAlertDialogNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  private mounted: boolean = false;
  private showing: boolean = false;
  private dismissedByUser: boolean = false;

  aboutToAppear(): void {
    this.mounted = true;
    this.syncNode();
  }

  aboutToDisappear(): void {
    this.mounted = false;
    this.showing = false;
    this.dismissedByUser = false;
  }

  private syncNode(): void {
    if (!this.mounted) return;
    const node = this.host.getNode(this.nodeId);
    if (node === undefined) return;
    const wantOpen = node.props.isPresented === true;
    if (!wantOpen) {
      this.dismissedByUser = false;
    }
    if (wantOpen && !this.showing && !this.dismissedByUser) {
      this.showing = true;
      this.present(node);
    } else if (!wantOpen && this.showing) {
      this.showing = false;
    }
  }

  private present(node: ArkNode): void {
    const title = node.props.title !== undefined ? node.props.title : '';
    const subtitle = node.props.subtitle !== undefined ? node.props.subtitle : '';
    const message = node.props.message !== undefined ? node.props.message : '';
    const autoCancel = node.props.autoCancel !== false;
    const alignment = resolveDialogAlignment(node.props.dialogAlignment);
    let settled = false;

    const handleCancel = (): void => {
      this.showing = false;
      this.dismissedByUser = true;
      if (!settled) {
        settled = true;
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.hasOnDismiss === true) {
          this.host.emit(this.nodeId, 'onDismiss', true);
        }
      }
    };

    const primary = node.props.primaryButton;
    const secondary = node.props.secondaryButton;
    const confirm = node.props.confirmButton;

    try {
      if (primary !== undefined && secondary !== undefined) {
        const params: AlertDialogParamWithButtons = {
          title: title,
          subtitle: subtitle,
          message: message,
          autoCancel: autoCancel,
          alignment: alignment,
          primaryButton: {
            value: primary.value,
            fontColor: primary.fontColor,
            backgroundColor: primary.backgroundColor,
            action: () => {
              this.showing = false;
              this.dismissedByUser = true;
              settled = true;
              const latest = this.host.getNode(this.nodeId);
              if (latest !== undefined && latest.props.hasOnAction === true) {
                this.host.emit(
                  this.nodeId,
                  'onAction',
                  primary.actionId !== undefined ? primary.actionId : 'primary'
                );
              }
              if (latest !== undefined && latest.props.hasOnDismiss === true) {
                this.host.emit(this.nodeId, 'onDismiss', true);
              }
            }
          },
          secondaryButton: {
            value: secondary.value,
            fontColor: secondary.fontColor,
            backgroundColor: secondary.backgroundColor,
            action: () => {
              this.showing = false;
              this.dismissedByUser = true;
              settled = true;
              const latest = this.host.getNode(this.nodeId);
              if (latest !== undefined && latest.props.hasOnAction === true) {
                this.host.emit(
                  this.nodeId,
                  'onAction',
                  secondary.actionId !== undefined ? secondary.actionId : 'secondary'
                );
              }
              if (latest !== undefined && latest.props.hasOnDismiss === true) {
                this.host.emit(this.nodeId, 'onDismiss', true);
              }
            }
          },
          cancel: handleCancel
        };
        this.getUIContext().showAlertDialog(params);
      } else {
        const btn = confirm !== undefined ? confirm : (primary !== undefined ? primary : secondary);
        const fallbackActionId =
          btn === secondary ? 'secondary' : (btn === primary ? 'primary' : 'confirm');
        const params: AlertDialogParamWithConfirm = {
          title: title,
          subtitle: subtitle,
          message: message,
          autoCancel: autoCancel,
          alignment: alignment,
          confirm: {
            value: btn !== undefined ? btn.value : '确定',
            fontColor: btn !== undefined ? btn.fontColor : undefined,
            backgroundColor: btn !== undefined ? btn.backgroundColor : undefined,
            action: () => {
              this.showing = false;
              this.dismissedByUser = true;
              settled = true;
              const latest = this.host.getNode(this.nodeId);
              if (latest !== undefined && latest.props.hasOnAction === true) {
                this.host.emit(
                  this.nodeId,
                  'onAction',
                  btn !== undefined && btn.actionId !== undefined ? btn.actionId : fallbackActionId
                );
              }
              if (latest !== undefined && latest.props.hasOnDismiss === true) {
                this.host.emit(this.nodeId, 'onDismiss', true);
              }
            }
          },
          cancel: handleCancel
        };
        this.getUIContext().showAlertDialog(params);
      }
    } catch (_error) {
      this.showing = false;
    }
  }

  build() {
    Stack().width(0).height(0)
  }
}

class ArkActionSheetParams {
  public title: string;
  public subtitle: string;
  public message: string;
  public confirmText: string;
  public sheets: ArkActionSheetItem[];
  public isDark: boolean;
  public isRtl: boolean;
  public onSelectItem: (entry: ArkActionSheetItem) => void;
  public onCancel: () => void;

  constructor(
    title: string,
    subtitle: string,
    message: string,
    confirmText: string,
    sheets: ArkActionSheetItem[],
    isDark: boolean,
    isRtl: boolean,
    onSelectItem: (entry: ArkActionSheetItem) => void,
    onCancel: () => void
  ) {
    this.title = title;
    this.subtitle = subtitle;
    this.message = message;
    this.confirmText = confirmText;
    this.sheets = sheets;
    this.isDark = isDark;
    this.isRtl = isRtl;
    this.onSelectItem = onSelectItem;
    this.onCancel = onCancel;
  }
}

@Component
struct ArkActionSheetBody {
  public params!: ArkActionSheetParams;

  build() {
    Column() {
      if (
        this.params.title.length > 0 ||
        this.params.subtitle.length > 0 ||
        this.params.message.length > 0
      ) {
        Column() {
          if (this.params.title.length > 0) {
            Text(this.params.title)
              .fontSize(20)
              .fontWeight(FontWeight.Bold)
              .fontColor(this.params.isDark ? '#ffffff' : '#182431')
              .textAlign(TextAlign.Center)
              .maxLines(2)
              .textOverflow({ overflow: TextOverflow.Ellipsis })
          }
          if (this.params.subtitle.length > 0) {
            Text(this.params.subtitle)
              .fontSize(14)
              .fontColor(this.params.isDark ? '#99ffffff' : '#66182431')
              .textAlign(TextAlign.Center)
              .maxLines(2)
              .textOverflow({ overflow: TextOverflow.Ellipsis })
              .margin({ top: this.params.title.length > 0 ? 4 : 0 })
          }
          if (this.params.message.length > 0) {
            Text(this.params.message)
              .fontSize(14)
              .lineHeight(20)
              .fontColor(this.params.isDark ? '#b3ffffff' : '#99182431')
              .textAlign(TextAlign.Center)
              .margin({
                top: (this.params.title.length > 0 || this.params.subtitle.length > 0) ? 8 : 0
              })
          }
        }
        .width('100%')
        .padding({ top: 22, bottom: 14, left: 24, right: 24 })
        .alignItems(HorizontalAlign.Center)
      }

      if (
        (this.params.title.length > 0 ||
          this.params.subtitle.length > 0 ||
          this.params.message.length > 0) &&
        this.params.sheets.length > 0
      ) {
        Divider()
          .color(this.params.isDark ? '#1fffffff' : '#14000000')
          .strokeWidth(0.5)
          .margin({ left: 24, right: 24 })
      }

      if (this.params.sheets.length > 0) {
        Scroll() {
          Column() {
            ForEach(
              this.params.sheets,
              (entry: ArkActionSheetItem, idx: number) => {
                Column() {
                  if (idx > 0) {
                    Divider()
                      .color(this.params.isDark ? '#1fffffff' : '#14000000')
                      .strokeWidth(0.5)
                      .margin({ left: 12, right: 12 })
                  }
                  Button({ type: ButtonType.Normal, stateEffect: true }) {
                    Row() {
                      Text(entry.title)
                        .fontSize(16)
                        .fontWeight(FontWeight.Medium)
                        .fontColor(this.params.isDark ? '#ffffff' : '#182431')
                        .maxLines(2)
                        .textOverflow({ overflow: TextOverflow.Ellipsis })
                        .layoutWeight(1)
                    }
                    .width('100%')
                    .constraintSize({ minHeight: 52 })
                    .padding({ top: 14, bottom: 14, left: 12, right: 12 })
                    .alignItems(VerticalAlign.Center)
                  }
                  .width('100%')
                  .padding(0)
                  .backgroundColor(Color.Transparent)
                  .borderRadius(12)
                  .onClick(() => {
                    this.params.onSelectItem(entry);
                  })
                }
                .width('100%')
              },
              (entry: ArkActionSheetItem, idx: number) => `${idx}_${entry.id}_${entry.title}`
            )
          }
          .width('100%')
          .padding({ top: 6, bottom: 6, left: 12, right: 12 })
        }
        .width('100%')
        .constraintSize({ maxHeight: 360 })
        .scrollBar(BarState.Auto)
      }

      if (this.params.confirmText.length > 0) {
        Row() {
          Button(this.params.confirmText, { type: ButtonType.Capsule, stateEffect: true })
            .width('100%')
            .height(44)
            .fontSize(16)
            .fontWeight(FontWeight.Medium)
            .fontColor('#0a59f7')
            .backgroundColor(this.params.isDark ? '#3a3a3c' : '#f1f3f5')
            .onClick(() => {
              this.params.onCancel();
            })
        }
        .width('100%')
        .padding({ top: 8, bottom: 16, left: 16, right: 16 })
      }
    }
    .width('92%')
    .constraintSize({ maxWidth: 400 })
    .direction(this.params.isRtl ? Direction.Rtl : Direction.Ltr)
    .backgroundColor(this.params.isDark ? '#262629' : '#ffffff')
    .borderRadius(28)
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
function buildArkActionSheet(params: ArkActionSheetParams) {
  ArkActionSheetBody({ params: params })
}

@Component
export struct ArkActionSheetNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  private mounted: boolean = false;
  private showing: boolean = false;
  private dismissedByUser: boolean = false;
  private contentNode?: ComponentContent<ArkActionSheetParams>;
  private closedByCode: Set<ComponentContent<ArkActionSheetParams>> =
    new Set<ComponentContent<ArkActionSheetParams>>();

  aboutToAppear(): void {
    this.mounted = true;
    this.syncNode();
  }

  aboutToDisappear(): void {
    this.mounted = false;
    this.dismissedByUser = false;
    this.closeDialogInternal();
  }

  private closeDialogInternal(): void {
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
    const wantOpen = node.props.isPresented === true;
    if (!wantOpen) {
      this.dismissedByUser = false;
    }
    if (wantOpen && !this.showing && !this.dismissedByUser) {
      this.showing = true;
      this.present(node);
    } else if (!wantOpen && this.showing) {
      this.closeDialogInternal();
    }
  }

  private present(node: ArkNode): void {
    const rawSheets: ArkActionSheetItem[] =
      node.props.sheets !== undefined ? node.props.sheets : [];
    const sheets: ArkActionSheetItem[] = [];
    for (let i = 0; i < rawSheets.length; i++) {
      sheets.push(rawSheets[i]);
    }
    let settled = false;
    const emitDismissOnce = (): void => {
      if (settled) return;
      settled = true;
      const latest = this.host.getNode(this.nodeId);
      if (latest !== undefined && latest.props.hasOnDismiss === true) {
        this.host.emit(this.nodeId, 'onDismiss', true);
      }
    };

    const title = node.props.title !== undefined ? node.props.title : '';
    const subtitle = node.props.subtitle !== undefined ? node.props.subtitle : '';
    const message = node.props.message !== undefined ? node.props.message : '';
    const confirmText = node.props.confirmText !== undefined ? node.props.confirmText : '取消';
    const alignment = resolveActionSheetAlignment(node.props.dialogAlignment);
    const dyOffset =
      alignment === DialogAlignment.Bottom
        ? -16
        : (alignment === DialogAlignment.Top ? 16 : 0);

    const params = new ArkActionSheetParams(
      title,
      subtitle,
      message,
      confirmText,
      sheets,
      this.host.isDark,
      this.host.isRtl,
      (entry: ArkActionSheetItem) => {
        this.dismissedByUser = true;
        this.closeDialogInternal();
        const latest = this.host.getNode(this.nodeId);
        if (latest !== undefined && latest.props.hasOnSelect === true) {
          this.host.emit(this.nodeId, 'onSelect', entry.id.length > 0 ? entry.id : entry.title);
        }
        emitDismissOnce();
      },
      () => {
        this.dismissedByUser = true;
        this.closeDialogInternal();
        emitDismissOnce();
      }
    );

    try {
      const uiContext = this.getUIContext();
      const content = new ComponentContent<ArkActionSheetParams>(
        uiContext,
        wrapBuilder(buildArkActionSheet),
        params
      );
      this.contentNode = content;
      const opts: promptAction.BaseDialogOptions = {
        alignment: alignment,
        offset: { dx: 0, dy: dyOffset },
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
          } catch (_disposeErr) {
            // Ignore dispose failures.
          }
          if (!wasProgrammatic) {
            emitDismissOnce();
          }
        }
      };
      uiContext.getPromptAction().openCustomDialog(content, opts);
    } catch (_error) {
      this.showing = false;
      this.contentNode = undefined;
    }
  }

  build() {
    Stack().width(0).height(0)
  }
}

@Component
export struct ArkToastNode {
  public nodeId: string = '';
  public host!: ArkHostBridge;
  @Consume('arkHostRevision') @Watch('syncNode') revision: number = 0;
  private mounted: boolean = false;
  private lastTrigger: number = 0;

  aboutToAppear(): void {
    this.mounted = true;
    const node = this.host.getNode(this.nodeId);
    if (node !== undefined && node.props.toastTrigger !== undefined && node.props.toastTrigger > 0) {
      this.lastTrigger = node.props.toastTrigger;
      this.show(node);
    }
  }

  aboutToDisappear(): void {
    this.mounted = false;
  }

  private syncNode(): void {
    if (!this.mounted) return;
    const node = this.host.getNode(this.nodeId);
    if (node === undefined) return;
    const trigger = node.props.toastTrigger !== undefined ? node.props.toastTrigger : 0;
    if (trigger !== this.lastTrigger) {
      this.lastTrigger = trigger;
      if (trigger > 0) {
        this.show(node);
      }
    }
  }

  private show(node: ArkNode): void {
    const msg = node.props.message !== undefined ? node.props.message : '';
    if (msg.length === 0) return;
    const opts: promptAction.ShowToastOptions = {
      message: msg,
      duration: node.props.duration !== undefined && node.props.duration > 0 ? node.props.duration : 2000
    };
    if (node.props.toastBottom !== undefined) {
      opts.bottom = node.props.toastBottom;
    }
    if (node.props.toastShowMode === 'topMost') {
      opts.showMode = promptAction.ToastShowMode.TOP_MOST;
    }
    if (node.props.backgroundColor !== undefined) {
      opts.backgroundColor = node.props.backgroundColor;
      opts.backgroundBlurStyle = BlurStyle.NONE;
    }
    if (node.props.toastTextColor !== undefined) {
      opts.textColor = node.props.toastTextColor;
    }
    try {
      this.getUIContext().getPromptAction().showToast(opts);
    } catch (_error) {
      // Ignore if context is unavailable.
    }
  }

  build() {
    Stack().width(0).height(0)
  }
}
