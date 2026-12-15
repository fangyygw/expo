import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { resourceManager } from '@kit.LocalizationKit';

interface SymbolSettings {
  name: string;
  size?: number;
  tintColor?: string;
  weight?: string;
}
@Component
export struct SymbolSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop @Watch('refresh') payload: string = '{}';
  @State private glyph: string = '';
  @State private glyphSize: number = 24;
  @State private tint: string = '#1d1d1f';
  @State private thickness: number = 400;

  aboutToAppear(): void { this.refresh(); }
  private refresh(): void {
    const options = JSON.parse(this.payload) as SymbolSettings;
    const weights: string[] = ['ultraLight','thin','light','regular','medium','semibold','bold','heavy','black'];
    const index = weights.indexOf(options.weight ?? 'regular');
    this.thickness = index < 0 ? 400 : (index + 1) * 100;
    this.glyphSize = options.size ?? 24;
    this.tint = options.tintColor ?? '#1d1d1f';
    try {
      this.glyph = String.fromCodePoint(resourceManager.getSystemResourceManager().getSymbolByName(options.name));
    } catch (error) {
      this.glyph = '';
    }
  }
  build() {
    Text(this.glyph)
      .fontFamily('HM Symbol')
      .fontWeight(this.thickness)
      .fontColor(this.tint)
      .fontSize(String(this.glyphSize) + 'vp')
      .textAlign(TextAlign.Center)
      .width('100%')
      .height('100%')
  }
}
