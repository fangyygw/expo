import { RNComponentContext } from '@rnoh/react-native-openharmony';
import { emitExpoViewEvent } from '@expo-rnoh/expo-modules-core';

@Component
export struct GLSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop tag: number = 0;
  @Prop props: Record<string, Object> = {};
  @Prop revision: number = 0;
  private controller: XComponentController = new XComponentController();
  private hasSurface: boolean = false;

  private notifyDestroy(): void {
    if (!this.hasSurface) {
      return;
    }
    this.hasSurface = false;
    const data: Record<string, boolean> = {};
    emitExpoViewEvent(this.ctx, this.tag, this.viewId, 'onSurfaceDestroy', data);
  }

  aboutToDisappear(): void {
    this.notifyDestroy();
  }

  build() {
    XComponent({id: this.viewId, type: XComponentType.SURFACE, controller: this.controller})
      .width('100%')
      .height('100%')
      .onLoad(() => {
        this.hasSurface = true;
        const data: Record<string, string> = {};
        data['surfaceId'] = this.controller.getXComponentSurfaceId();
        emitExpoViewEvent(this.ctx, this.tag, this.viewId, 'onSurfaceCreate', data);
      })
      .onDestroy(() => {
        this.notifyDestroy();
      })
  }
}
