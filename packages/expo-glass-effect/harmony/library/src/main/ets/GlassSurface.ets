import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface Effect { style: string; }
interface Glass {
  glassEffectStyle?: string | Effect;
  tintColor?: string;
  colorScheme?: string;
  isInteractive?: boolean;
}

@Component
export struct GlassSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private tint: string = '#28ffffff';
  @State private blurAmount: number = 16;
  @State private interactive: boolean = false;
  @State private pressed: boolean = false;
  aboutToAppear(): void {
    this.update();
  }

  private update(): void {
    const options = JSON.parse(this.payload) as Glass;
    const value = options.glassEffectStyle;
    const style = typeof value === 'string' ? value : value?.style;
    this.interactive = options.isInteractive ?? false;
    this.blurAmount = style === 'none' ? 0 : style === 'clear' ? 6 : 16;
    this.tint = this.blurAmount === 0 ? '#00000000' : options.colorScheme === 'dark' ? '#42101010' : '#2affffff';
    if (options.tintColor && /^#[a-f0-9]{6}$/i.test(options.tintColor) && this.blurAmount > 0) {
      this.tint = '#42' + options.tintColor.substring(1);
    }
  }

  build() {
    Stack() {}
      .width('100%')
      .height('100%')
      .backdropBlur(this.blurAmount)
      .backgroundColor(this.tint)
      .border({ color: '#55ffffff', width: this.blurAmount > 0 ? 0.5 : 0 })
      .opacity(this.pressed ? 0.75 : 1)
      .onTouch((event: TouchEvent) => {
        this.pressed = this.interactive && event.type === TouchType.Down;
      })
  }
}
