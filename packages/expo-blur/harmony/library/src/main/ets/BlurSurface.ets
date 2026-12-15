import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface BlurOptions {
  intensity?: number;
  tint?: string;
  blurReductionFactor?: number;
}

@Component
export struct BlurSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private radius: number = 0;
  @State private tint: string = '#00000000';

  aboutToAppear(): void {
    this.update();
  }

  private update(): void {
    const options = JSON.parse(this.payload) as BlurOptions;
    const amount = Math.min(100, Math.max(0, options.intensity ?? 50));
    this.radius = amount / Math.max(1, options.blurReductionFactor ?? 4);
    const dark = options.tint?.toLowerCase().includes('dark');
    const opacity = Math.round(amount * (dark ? 1.1 : 0.8)).toString(16).padStart(2, '0');
    this.tint = '#' + opacity + (dark ? '151515' : 'ffffff');
  }

  build() {
    Stack() {}
      .width('100%')
      .height('100%')
      .backdropBlur(this.radius)
      .backgroundColor(this.tint)
      .hitTestBehavior(HitTestMode.Transparent)
  }
}
