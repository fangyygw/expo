import { RNComponentContext } from '@rnoh/react-native-openharmony';

interface Gradient {
  angle?: string;
  stops?: [string, number][];
}

@Component
export struct LinearGradientSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('update') payload: string = '{}';
  @State private angle: string = '180deg';
  @State private stops: [ResourceColor, number][] = [['#00000000', 0], ['#00000000', 1]];

  aboutToAppear(): void {
    this.update();
  }

  private update(): void {
    const options = JSON.parse(this.payload) as Gradient;
    this.angle = options.angle ?? '180deg';
    if (options.stops && options.stops.length >= 2) this.stops = options.stops;
  }

  build() {
    Stack() {}
      .width('100%')
      .height('100%')
      .linearGradient({ angle: this.angle, colors: this.stops })
      .hitTestBehavior(HitTestMode.Transparent)
  }
}
