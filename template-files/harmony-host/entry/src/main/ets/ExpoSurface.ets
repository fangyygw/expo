import { ComponentBuilderContext, Descriptor, RNComponentContext, RNViewBase } from '@rnoh/react-native-openharmony';
import { ExpoContent } from './ExpoContent';

interface SurfaceProps {
  expoName?: string;
  expoProps?: Object;
  expoViewId?: string;
}

@Component
struct ExpoSurface {
  public ctx!: RNComponentContext;
  public tag: number = 0;
  @State private name: string = '';
  @State private propsObj: Record<string, Object> = {};
  @State private revision: number = 0;
  @State private viewId: string = '';
  private unsubscribe?: () => void;

  private update(descriptor: Descriptor): void {
    const raw = descriptor.rawProps as SurfaceProps;
    const bound = descriptor.props as SurfaceProps;
    this.name = raw.expoName ?? '';
    this.viewId = raw.expoViewId ?? '';
    const candidate: Object | undefined =
      bound?.expoProps !== undefined ? bound.expoProps : raw.expoProps;
    if (candidate === undefined || candidate === null) {
      this.propsObj = {};
    } else if (typeof candidate === 'string') {
      const rawJson: string = candidate as string;
      if (rawJson.length > 0) {
        try {
          const parsed = JSON.parse(rawJson) as Object;
          this.propsObj =
            typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
              ? (parsed as Record<string, Object>)
              : {};
        } catch (_error) {
          this.propsObj = {};
        }
      } else {
        this.propsObj = {};
      }
    } else if (!Array.isArray(candidate)) {
      this.propsObj = candidate as Record<string, Object>;
    } else {
      this.propsObj = {};
    }
    this.revision += 1;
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
      ExpoContent({
        name: this.name,
        props: this.propsObj,
        revision: this.revision,
        viewId: this.viewId,
        tag: this.tag,
        ctx: this.ctx
      })
    }
  }
}

@Builder
export function buildExpoSurface(ctx: ComponentBuilderContext) {
  ExpoSurface({ ctx: ctx.rnComponentContext, tag: ctx.tag })
}
