import {
  ArkHostBridge,
  ArkNode,
  parseFontWeight
} from '../ArkTypes';
import { ArkNodeModifier, extractArkAnimation, hasModifier } from '../ArkModifiers';

@Component
export struct ArkMarqueeNode {
  @Prop node: ArkNode;
  @Prop isDark: boolean = false;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  private marqueeKey(): string {
    return (
      String(this.node.props.marqueeStart !== false) +
      ':' +
      String(this.node.props.marqueeStep ?? 6) +
      ':' +
      String(this.node.props.marqueeLoop ?? -1) +
      ':' +
      String(this.node.props.fromStart !== false) +
      ':' +
      (this.node.props.src !== undefined ? this.node.props.src : '')
    );
  }

  build() {
    Stack() {
      ForEach([this.marqueeKey()], (_k: string) => {
        Marquee({
          start: this.node.props.marqueeStart !== false,
          step: this.node.props.marqueeStep !== undefined ? this.node.props.marqueeStep : 6,
          loop: this.node.props.marqueeLoop !== undefined ? this.node.props.marqueeLoop : -1,
          fromStart: this.node.props.fromStart !== false,
          src: this.node.props.src !== undefined ? this.node.props.src : ''
        })
          .width(
            hasModifier(this.node.modifiers, 'width') || hasModifier(this.node.modifiers, 'size')
              ? undefined
              : '100%'
          )
          .fontColor(
            this.node.props.fontColor !== undefined
              ? this.node.props.fontColor
              : (this.isDark ? '#f5f5f7' : '#182431')
          )
          .fontSize(this.node.props.fontSize !== undefined ? this.node.props.fontSize : 16)
          .fontWeight(parseFontWeight(this.node.props.fontWeight, this.node.props.fontWeightNum))
          .allowScale(this.node.props.allowScale !== false)
          .onStart(() => {
            if (this.node.props.hasOnStart === true) {
              this.host.emit(this.node.id, 'onStart', true);
            }
          })
          .onBounce(() => {
            if (this.node.props.hasOnBounce === true) {
              this.host.emit(this.node.id, 'onBounce', true);
            }
          })
          .onFinish(() => {
            if (this.node.props.hasOnFinish === true) {
              this.host.emit(this.node.id, 'onFinish', true);
            }
          })
          .attributeModifier(
            new ArkNodeModifier<MarqueeAttribute>(
              this.node.modifiers,
              this.node.id,
              this.host.emit,
              true,
              true,
              this.isRtl
            )
          )
          .animation(extractArkAnimation(this.node.modifiers))
      }, (k: string) => k)
    }
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
export struct ArkDataPanelNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  private buildColors(): Array<ResourceColor> | undefined {
    const raw = this.node.props.valueColors;
    if (raw === undefined || raw.length === 0) {
      return undefined;
    }
    const colors: Array<ResourceColor> = [];
    for (let i = 0; i < raw.length; i++) {
      colors.push(raw[i]);
    }
    return colors;
  }

  private panelKey(): string {
    const vals = this.node.props.values !== undefined ? this.node.props.values.join(',') : '';
    return (
      (this.node.props.panelType === 'line' ? 'line' : 'circle') +
      ':' +
      vals +
      ':' +
      String(this.node.props.max ?? 100)
    );
  }

  build() {
    Stack() {
      ForEach([this.panelKey()], (_k: string) => {
        if (this.node.props.panelType === 'line') {
          DataPanel({
            values: this.node.props.values !== undefined ? this.node.props.values : [25, 25, 25],
            max: this.node.props.max !== undefined ? this.node.props.max : 100,
            type: DataPanelType.Line
          })
            .closeEffect(this.node.props.closeEffect === true)
            .valueColors(this.buildColors())
            .trackBackgroundColor(
              this.node.props.trackBackgroundColor !== undefined
                ? this.node.props.trackBackgroundColor
                : '#14182431'
            )
            .attributeModifier(
              new ArkNodeModifier<DataPanelAttribute>(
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
          DataPanel({
            values: this.node.props.values !== undefined ? this.node.props.values : [25, 25, 25],
            max: this.node.props.max !== undefined ? this.node.props.max : 100,
            type: DataPanelType.Circle
          })
            .closeEffect(this.node.props.closeEffect === true)
            .valueColors(this.buildColors())
            .trackBackgroundColor(
              this.node.props.trackBackgroundColor !== undefined
                ? this.node.props.trackBackgroundColor
                : '#14182431'
            )
            .strokeWidth(this.node.props.strokeWidth !== undefined ? this.node.props.strokeWidth : 20)
            .attributeModifier(
              new ArkNodeModifier<DataPanelAttribute>(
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
    .direction(this.isRtl ? Direction.Rtl : Direction.Ltr)
  }
}

@Component
export struct ArkQRCodeNode {
  @Prop node: ArkNode;
  @Prop isRtl: boolean = false;
  public host!: ArkHostBridge;

  build() {
    QRCode(this.node.props.qrValue !== undefined ? this.node.props.qrValue : '')
      .color(this.node.props.color !== undefined ? this.node.props.color : '#182431')
      .backgroundColor(
        this.node.props.backgroundColor !== undefined ? this.node.props.backgroundColor : '#ffffff'
      )
      .contentOpacity(
        this.node.props.contentOpacity !== undefined ? this.node.props.contentOpacity : 1
      )
      .attributeModifier(
        new ArkNodeModifier<QRCodeAttribute>(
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
