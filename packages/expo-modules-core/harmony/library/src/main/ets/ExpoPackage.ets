import { common, Want } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { LifecycleState, RNOHPackage, UITurboModule, UITurboModuleContext } from '@rnoh/react-native-openharmony';
import { ExpoError, ExpoModule, ExpoModuleContext, ExpoViewConfig } from './ExpoModule';


class Descriptor {
  public name: string;
  public constants: Record<string, Object>;
  public methods: string[] = [];
  public syncMethods: string[] = [];

  constructor(module: ExpoModule) {
    this.name = module.name;
    this.constants = module.constants;
    module.methods.forEach((_, key: string) => this.methods.push(key));
    module.syncMethods.forEach((_, key: string) => this.syncMethods.push(key));
  }
}

class Reply {
  public value: Object | null | undefined = undefined;
  public error: string = '';
  public code: string = '';

  public fail(error: Error): void {
    this.code = error instanceof ExpoError ? error.code : 'ERR_HARMONY_MODULE';
    this.error = error.message || String(error);
  }
}

const registries: WeakMap<common.UIAbilityContext, Registry> = new WeakMap();

const pendingWants: WeakMap<common.UIAbilityContext, Want> = new WeakMap();

export function dispatchExpoWant(ability: common.UIAbilityContext, want: Want): void {
  const registry = registries.get(ability);
  if (registry) registry.receiveWant(want);
  else pendingWants.set(ability, want);
}

export function dispatchExpoURL(ability: common.UIAbilityContext, url: string): void {
  registries.get(ability)?.receiveURL(url);
}

class Registry extends UITurboModule {
  private subscriptions: Array<() => void> = [];
  private modules: Map<string, ExpoModule> = new Map();

  private context: ExpoModuleContext;

  constructor(ctx: UITurboModuleContext, modules: ExpoModule[], context: ExpoModuleContext) {
    super(ctx);
    this.context = context;
    modules.forEach((module: ExpoModule) => {
      module.initializeModule();
      if (this.modules.has(module.name)) {
        throw new Error('Duplicate Expo module: ' + module.name);
      }
      this.modules.set(module.name, module);
    });
    this.subscriptions.push(ctx.rnInstance.subscribeToLifecycleEvents('FOREGROUND', () => this.stateChanged('active')));
    this.subscriptions.push(ctx.rnInstance.subscribeToLifecycleEvents('BACKGROUND', () => this.stateChanged('background')));
    const state = ctx.rnInstance.getLifecycleState();
    this.stateChanged(state === LifecycleState.PAUSED ? 'background' : 'active');
  }

  private stateChanged(state: string): void {
    if (this.context.appState === state) return;
    this.context.appState = state;
    this.modules.forEach((module: ExpoModule) => {
      try {
        module.onAppStateChange?.(state);
      } catch (error) {
        console.warn(module.name + ' lifecycle: ' + (error as Error).message);
      }
    });
  }

  public receiveWant(want: Want): void {
    this.modules.forEach((module: ExpoModule) => module.onWant(want));
  }

  public receiveURL(url: string): void {
    this.modules.forEach((module: ExpoModule) => module.onURL(url));
  }

  public releaseObject(id: number): void {
    this.context.resources.release(id);
  }

  public viewConfigs(): string {
    const configs: Record<string, ExpoViewConfig> = {};
    this.modules.forEach((module: ExpoModule) => {
      Object.keys(module.views).forEach((key: string) => {
        configs[key === 'default' ? module.name : module.name + '_' + key] = module.views[key];
      });
    });
    return JSON.stringify(configs);
  }

  public describe(): string {
    const result: Descriptor[] = [];
    this.modules.forEach((module: ExpoModule) => result.push(new Descriptor(module)));
    return JSON.stringify(result);
  }

  public directories(): string {
    return JSON.stringify([this.ctx.uiAbilityContext.cacheDir, this.ctx.uiAbilityContext.filesDir]);
  }

  public uuid(): string {
    return util.generateRandomUUID(true);
  }

  public observe(name: string, event: string, active: boolean): void {
    this.modules.get(name)?.observe(event, active);
    const key = name + ':' + event;
    if (active) this.context.observing.add(key);
    else this.context.observing.delete(key);
  }

  public invokeSync(name: string, method: string, args: string): string {
    const reply = new Reply();
    try {
      const call = this.modules.get(name)?.syncMethods.get(method);
      if (!call) {
        throw new ExpoError('ERR_UNKNOWN_METHOD', name + '.' + method);
      }
      reply.value = call(JSON.parse(args) as Object[]);
    } catch (error) {
      reply.fail(error as Error);
    }
    return JSON.stringify(reply);
  }

  public async invoke(name: string, method: string, args: string): Promise<string> {
    const reply = new Reply();
    try {
      const params = JSON.parse(args) as Object[];
      const call = method === '__view' ? this.context.resources.views.get(params.shift() as string) :
        this.modules.get(name)?.methods.get(method);
      if (!call) {
        throw new ExpoError('ERR_UNKNOWN_METHOD', name + '.' + method);
      }
      reply.value = await call(params);
    } catch (error) {
      reply.fail(error as Error);
    }
    return JSON.stringify(reply);
  }

  public override __onDestroy__(): void {
    if (registries.get(this.ctx.uiAbilityContext) === this) {
      registries.delete(this.ctx.uiAbilityContext);
    }
    this.subscriptions.splice(0).forEach((unsubscribe: () => void) => unsubscribe());
    this.stateChanged('inactive');
    this.modules.forEach((module: ExpoModule) => {
      try {
        module.destroy();
      } catch (error) {
        console.warn(module.name + ' cleanup: ' + (error as Error).message);
      }
    });
    this.modules.clear();
    this.context.resources.destroy();
  }
}

type Factory = (ctx: UITurboModuleContext) => UITurboModule | null;

export abstract class ExpoPackage extends RNOHPackage {
  public menu: (items: string[] | null) => void = () => {};
  public emitMenu: (name: string) => void = () => {};
  public showRNMenu: () => void = () => {};
  public splash: (visible: boolean, duration: number) => void = () => {};
  public abstract createModules(context: ExpoModuleContext): ExpoModule[];

  public override getUITurboModuleFactoryByNameMap(): Map<string, Factory> {
    const factories = new Map<string, Factory>();
    factories.set('ExpoModulesCore', (ctx: UITurboModuleContext): UITurboModule => {
      const context = new ExpoModuleContext(ctx.uiAbilityContext, (name: string, value: Object) => {
        ctx.rnInstance.emitDeviceEvent(name, value);
      }, (family: string, path: string) => {
        ctx.rnInstance.registerFont(family, path);
      });
      context.menu = this.menu;
      this.emitMenu = (name: string): void => ctx.rnInstance.emitDeviceEvent('registeredCallbackFired', name);
      this.showRNMenu = (): void => ctx.devMenu.show();
      context.launchUri = ctx.launchUri;
      context.splash = this.splash;
      const registry = new Registry(ctx, this.createModules(context), context);
      registries.set(ctx.uiAbilityContext, registry);
      const pending = pendingWants.get(ctx.uiAbilityContext);
      if (pending) {
        pendingWants.delete(ctx.uiAbilityContext);
        registry.receiveWant(pending);
      }
      return registry;
    });
    return factories;
  }
}
