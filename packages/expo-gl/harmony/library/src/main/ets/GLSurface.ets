import { RNComponentContext } from '@rnoh/react-native-openharmony';

class SurfaceEvent {
  public type: string = 'onSurfaceCreate';
  public data: Record<string, string> = {};
  constructor(id: string) {
    this.data['surfaceId'] = id;
  }
}

@Component
export struct GLSurface {
  public ctx!: RNComponentContext;
  @Prop viewId: string = '';
  @Prop payload: string = '{}';
  private controller: XComponentController = new XComponentController();
  build() {
    XComponent({id: this.viewId, type: XComponentType.SURFACE, controller: this.controller})
      .width('100%')
      .height('100%')
      .onLoad(() => {
        const event = new SurfaceEvent(this.controller.getXComponentSurfaceId());
        this.ctx.rnInstance.emitDeviceEvent('expo:view:' + this.viewId, event);
      })
  }
}
