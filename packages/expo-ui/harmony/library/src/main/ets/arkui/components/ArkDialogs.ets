import { promptAction } from '@kit.ArkUI';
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

@Component
export struct ArkActionSheetNode {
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
    const rawSheets: ArkActionSheetItem[] =
      node.props.sheets !== undefined ? node.props.sheets : [];
    const sheets: SheetInfo[] = [];
    let settled = false;
    const emitDismiss = (): void => {
      this.showing = false;
      this.dismissedByUser = true;
      if (settled) return;
      settled = true;
      const latest = this.host.getNode(this.nodeId);
      if (latest !== undefined && latest.props.hasOnDismiss === true) {
        this.host.emit(this.nodeId, 'onDismiss', true);
      }
    };
    for (let i = 0; i < rawSheets.length; i++) {
      const entry = rawSheets[i];
      const info: SheetInfo = {
        title: entry.title,
        action: () => {
          this.showing = false;
          this.dismissedByUser = true;
          const latest = this.host.getNode(this.nodeId);
          if (latest !== undefined && latest.props.hasOnSelect === true) {
            this.host.emit(this.nodeId, 'onSelect', entry.id.length > 0 ? entry.id : entry.title);
          }
          emitDismiss();
        }
      };
      sheets.push(info);
    }

    const opts: ActionSheetOptions = {
      title: node.props.title !== undefined ? node.props.title : '',
      subtitle: node.props.subtitle !== undefined ? node.props.subtitle : '',
      message: node.props.message !== undefined ? node.props.message : '',
      autoCancel: node.props.autoCancel !== false,
      alignment: resolveDialogAlignment(node.props.dialogAlignment),
      confirm: {
        value: node.props.confirmText !== undefined ? node.props.confirmText : '取消',
        action: () => {
          emitDismiss();
        }
      },
      cancel: () => {
        emitDismiss();
      },
      sheets: sheets
    };

    try {
      this.getUIContext().showActionSheet(opts);
    } catch (_error) {
      this.showing = false;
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
