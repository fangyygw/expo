import { ComponentBuilderContext, Descriptor, RNComponentContext, RNViewBase } from '@rnoh/react-native-openharmony';
import { ExpoContent } from './ExpoContent';

interface SurfaceProps {
  expoName?: string;
  expoProps?: string;
  expoViewId?: string;
}

@Component
struct ExpoSurface {
  public ctx!: RNComponentContext;
  public tag: number = 0;
  @State private name: string = '';
  @State private payload: string = '{}';
  @State private viewId: string = '';
  private unsubscribe?: () => void;

  private update(descriptor: Descriptor): void {
    const props = descriptor.rawProps as SurfaceProps;
    this.name = props.expoName ?? '';
    this.payload = props.expoProps ?? '{}';
    this.viewId = props.expoViewId ?? '';
  }

  aboutToAppear(): void {
    this.update(this.ctx.descriptorRegistry.getDescriptor(this.tag));
    this.unsubscribe = this.ctx.descriptorRegistry.subscribeToDescriptorChanges(this.tag, (descriptor: Descriptor) => {
      this.update(descriptor);
    });
  }

  aboutToDisappear(): void {
    this.unsubscribe?.();
  }

  build() {
    RNViewBase({ ctx: this.ctx, tag: this.tag }) {
      ExpoContent({ name: this.name, payload: this.payload, viewId: this.viewId, ctx: this.ctx })
    }
  }
}

@Builder
export function buildExpoSurface(ctx: ComponentBuilderContext) {
  ExpoSurface({ ctx: ctx.rnComponentContext, tag: ctx.tag })
}
