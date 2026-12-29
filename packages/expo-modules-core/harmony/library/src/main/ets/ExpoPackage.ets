import { common, Want } from '@kit.AbilityKit';
import { util } from '@kit.ArkTS';
import { LifecycleState, RNComponentContext, RNOHPackage, UITurboModule, UITurboModuleContext } from '@rnoh/react-native-openharmony';
import {
  ExpoClassDefinition,
  ExpoError,
  ExpoModule,
  ExpoModuleContext,
  ExpoPropertyDefinition,
  ExpoViewConfig,
} from './ExpoModule';
import {
  SharedObject,
  SharedObjectEventEmitter,
  SharedObjectMetadata,
} from './SharedObject';

class PropertyDescriptor {
  public name: string;
  public hasGetter: boolean;
  public hasSetter: boolean;

  constructor(name: string, prop: ExpoPropertyDefinition) {
    this.name = name;
    this.hasGetter = true;
    this.hasSetter = prop.setter !== null;
  }
}

class ClassDescriptor {
  public name: string;
  public isSharedRef: boolean;
  public hasConstructor: boolean;
  public constants: Record<string, Object>;
  public properties: PropertyDescriptor[] = [];
  public methods: string[] = [];
  public syncMethods: string[] = [];
  public staticMethods: string[] = [];
  public staticSyncMethods: string[] = [];
  public events: string[] = [];

  constructor(cls: ExpoClassDefinition) {
    this.name = cls.name;
    this.isSharedRef = cls.isSharedRef;
    this.hasConstructor = cls.constructorFn !== null;
    this.constants = cls.constants;
    cls.properties.forEach((prop: ExpoPropertyDefinition, key: string) => {
      this.properties.push(new PropertyDescriptor(key, prop));
    });
    cls.methods.forEach((_, key: string) => {
      this.methods.push(key);
    });
    cls.syncMethods.forEach((_, key: string) => {
      this.syncMethods.push(key);
    });
    cls.staticMethods.forEach((_, key: string) => {
      this.staticMethods.push(key);
    });
    cls.staticSyncMethods.forEach((_, key: string) => {
      this.staticSyncMethods.push(key);
    });
    cls.events.forEach((eventName: string) => {
      this.events.push(eventName);
    });
  }
}

class Descriptor {
  public name: string;
  public constants: Record<string, Object>;
  public properties: PropertyDescriptor[] = [];
  public classes: ClassDescriptor[] = [];
  public methods: string[] = [];
  public syncMethods: string[] = [];

  constructor(module: ExpoModule) {
    this.name = module.name;
    this.constants = module.constants;
    module.properties.forEach((prop: ExpoPropertyDefinition, key: string) => {
      this.properties.push(new PropertyDescriptor(key, prop));
    });
    module.classes.forEach((cls: ExpoClassDefinition) => {
      this.classes.push(new ClassDescriptor(cls));
    });
    module.methods.forEach((_, key: string) => this.methods.push(key));
    module.syncMethods.forEach((_, key: string) => this.syncMethods.push(key));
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

  public hasModule(name: string): boolean {
    return this.modules.has(name);
  }

  public releaseObject(id: number): void {
    this.context.sharedObjects.delete(id);
    this.context.resources.release(id);
  }

  public coreVersion(): string {
    return '57.0.26-oh.8';
  }

  public setEventEmitter(callback: ((moduleName: string, eventName: string, payload: Object) => void) | null): void {
    this.context.emitModuleEvent = callback;
  }

  public setSharedObjectEventEmitter(callback: SharedObjectEventEmitter | null): void {
    this.context.emitSharedObjectEvent = callback;
  }

  public resolveSharedObjectDirect(id: number): SharedObject {
    return this.context.sharedObjects.get(id);
  }

  public resolveSharedObjectMetadataDirect(id: number): SharedObjectMetadata | null {
    return this.context.sharedObjects.getMetadataOrNull(id);
  }

  public registerSharedObjectDirect(
    obj: SharedObject,
    fallbackModuleName: string,
    fallbackClassName: string
  ): SharedObjectMetadata {
    return this.context.sharedObjects.register(obj, this.context, fallbackModuleName, fallbackClassName);
  }

  public constructClassDirect(
    moduleName: string,
    className: string,
    args: Object[]
  ): SharedObjectMetadata | null {
    const cls = this.modules.get(moduleName)?.classes.get(className);
    if (!cls || cls.constructorFn === null) {
      throw new ExpoError('ERR_UNKNOWN_CLASS', moduleName + '.' + className);
    }
    const result = cls.constructorFn(args);
    if (result instanceof SharedObject) {
      return this.context.sharedObjects.register(result, this.context, moduleName, className);
    }
    return null;
  }

  public getModulePropertyDirect(
    moduleName: string,
    propName: string
  ): Object | null | undefined {
    const prop = this.modules.get(moduleName)?.properties.get(propName);
    if (!prop) {
      throw new ExpoError('ERR_UNKNOWN_PROPERTY', moduleName + '.' + propName);
    }
    return prop.getter([]);
  }

  public setModulePropertyDirect(
    moduleName: string,
    propName: string,
    args: Object[]
  ): void {
    const prop = this.modules.get(moduleName)?.properties.get(propName);
    if (!prop || prop.setter === null) {
      throw new ExpoError('ERR_READONLY_PROPERTY', moduleName + '.' + propName);
    }
    prop.setter(args);
  }

  public getClassPropertyDirect(
    moduleName: string,
    className: string,
    propName: string,
    objectId: number
  ): Object | null | undefined {
    const prop = this.modules.get(moduleName)?.classes.get(className)?.properties.get(propName);
    if (!prop) {
      throw new ExpoError('ERR_UNKNOWN_PROPERTY', moduleName + '.' + className + '.' + propName);
    }
    const self = this.context.sharedObjects.get(objectId);
    return prop.getter([self]);
  }

  public setClassPropertyDirect(
    moduleName: string,
    className: string,
    propName: string,
    objectId: number,
    args: Object[]
  ): void {
    const prop = this.modules.get(moduleName)?.classes.get(className)?.properties.get(propName);
    if (!prop || prop.setter === null) {
      throw new ExpoError('ERR_READONLY_PROPERTY', moduleName + '.' + className + '.' + propName);
    }
    const self = this.context.sharedObjects.get(objectId);
    const params: Object[] = args.slice();
    params.unshift(self);
    prop.setter(params);
  }

  public callClassSyncDirect(
    moduleName: string,
    className: string,
    methodName: string,
    objectId: number,
    args: Object[]
  ): Object | null | undefined {
    const call = this.modules.get(moduleName)?.classes.get(className)?.syncMethods.get(methodName);
    if (!call) {
      throw new ExpoError('ERR_UNKNOWN_METHOD', moduleName + '.' + className + '.' + methodName);
    }
    const self = this.context.sharedObjects.get(objectId);
    const params: Object[] = args.slice();
    params.unshift(self);
    return call(params);
  }

  public async callClassAsyncDirect(
    moduleName: string,
    className: string,
    methodName: string,
    objectId: number,
    args: Object[]
  ): Promise<Object | null | undefined> {
    const call = this.modules.get(moduleName)?.classes.get(className)?.methods.get(methodName);
    if (!call) {
      throw new ExpoError('ERR_UNKNOWN_METHOD', moduleName + '.' + className + '.' + methodName);
    }
    const self = this.context.sharedObjects.get(objectId);
    const params: Object[] = args.slice();
    params.unshift(self);
    return await call(params);
  }

  public callClassStaticSyncDirect(
    moduleName: string,
    className: string,
    methodName: string,
    args: Object[]
  ): Object | null | undefined {
    const call = this.modules
      .get(moduleName)
      ?.classes.get(className)
      ?.staticSyncMethods.get(methodName);
    if (!call) {
      throw new ExpoError('ERR_UNKNOWN_METHOD', moduleName + '.' + className + '.' + methodName);
    }
    return call(args);
  }

  public async callClassStaticAsyncDirect(
    moduleName: string,
    className: string,
    methodName: string,
    args: Object[]
  ): Promise<Object | null | undefined> {
    const call = this.modules
      .get(moduleName)
      ?.classes.get(className)
      ?.staticMethods.get(methodName);
    if (!call) {
      throw new ExpoError('ERR_UNKNOWN_METHOD', moduleName + '.' + className + '.' + methodName);
    }
    return await call(args);
  }

  public observeSharedObjectDirect(objectId: number, eventName: string, active: boolean): void {
    const target = this.context.sharedObjects.getOrNull(objectId);
    if (target === null) {
      return;
    }
    if (active) {
      target.onStartListeningToEvent(eventName);
    } else {
      target.onStopListeningToEvent(eventName);
    }
  }

  public viewConfigsDirect(): Record<string, ExpoViewConfig> {
    const configs: Record<string, ExpoViewConfig> = {};
    this.modules.forEach((module: ExpoModule) => {
      Object.keys(module.views).forEach((key: string) => {
        configs[key === 'default' ? module.name : module.name + '_' + key] = module.views[key];
      });
    });
    return configs;
  }

  public describeDirect(): Descriptor[] {
    const result: Descriptor[] = [];
    this.modules.forEach((module: ExpoModule) => result.push(new Descriptor(module)));
    return result;
  }

  public directoriesDirect(): string[] {
    return [this.ctx.uiAbilityContext.cacheDir, this.ctx.uiAbilityContext.filesDir];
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

  public callSyncDirect(name: string, method: string, args: Object[]): Object | null | undefined {
    const call = this.modules.get(name)?.syncMethods.get(method);
    if (!call) {
      throw new ExpoError('ERR_UNKNOWN_METHOD', name + '.' + method);
    }
    return call(args);
  }

  public async callAsyncDirect(name: string, method: string, args: Object[]): Promise<Object | null | undefined> {
    const params: Object[] = args.slice();
    const call = method === '__view'
      ? this.context.resources.views.get(params.shift() as string)
      : this.modules.get(name)?.methods.get(method);
    if (!call) {
      throw new ExpoError('ERR_UNKNOWN_METHOD', name + '.' + method);
    }
    return await call(params);
  }

  public override __onDestroy__(): void {
    this.context.emitModuleEvent = null;
    this.context.emitSharedObjectEvent = null;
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
    this.context.sharedObjects.destroy();
    this.context.resources.destroy();
  }
}

type Factory = (ctx: UITurboModuleContext) => UITurboModule | null;

export class ExpoViewEventPayload {
  public type: string;
  public data: Object;

  constructor(type: string, data: Object) {
    this.type = type;
    this.data = data;
  }
}

export class ExpoViewStatePayload {
  public width?: number;
  public height?: number;
  public styleWidth?: number;
  public styleHeight?: number;

  constructor(width?: number, height?: number, styleWidth?: number, styleHeight?: number) {
    this.width = width;
    this.height = height;
    this.styleWidth = styleWidth;
    this.styleHeight = styleHeight;
  }
}

export function emitExpoViewEvent(
  ctx: RNComponentContext,
  tag: number,
  _viewId: string,
  type: string,
  data: Object
): void {
  if (tag <= 0) {
    return;
  }
  const payload = new ExpoViewEventPayload(type, data);
  ctx.rnInstance.emitComponentEvent(tag, 'expoEvent', payload);
}

export function updateExpoViewState(
  ctx: RNComponentContext,
  tag: number,
  width?: number,
  height?: number,
  styleWidth?: number,
  styleHeight?: number
): void {
  if (tag <= 0) {
    return;
  }
  ctx.rnInstance.updateState(
    'ExpoSurface',
    tag,
    new ExpoViewStatePayload(width, height, styleWidth, styleHeight)
  );
}

interface RNOHI18nManager {
  allowRTL(allow: boolean): void;
  forceRTL(force: boolean): void;
}

export abstract class ExpoPackage extends RNOHPackage {
  public menu: (items: string[] | null) => void = () => {};
  public emitMenu: (name: string) => void = () => {};
  public showRNMenu: () => void = () => {};
  public splash: (visible: boolean, duration: number) => void = () => {};
  public abstract createModules(context: ExpoModuleContext): ExpoModule[];

  public override getUITurboModuleFactoryByNameMap(): Map<string, Factory> {
    const factories = new Map<string, Factory>();
    factories.set('ExpoModulesCore', (ctx: UITurboModuleContext): UITurboModule => {
      let registryRef: Registry | null = null;
      let contextRef: ExpoModuleContext | null = null;
      const context = new ExpoModuleContext(ctx.uiAbilityContext, (name: string, value: Object) => {
        if (name.startsWith('expo:') && contextRef !== null && contextRef.emitModuleEvent !== null) {
          const secondColon = name.indexOf(':', 5);
          if (secondColon > 5) {
            const modName = name.substring(5, secondColon);
            const evtName = name.substring(secondColon + 1);
            if (registryRef !== null && registryRef.hasModule(modName)) {
              contextRef.emitModuleEvent(modName, evtName, value);
              return;
            }
          }
        }
        ctx.rnInstance.emitDeviceEvent(name, value);
      }, (family: string, path: string) => {
        ctx.rnInstance.registerFont(family, path);
      });
      contextRef = context;
      context.menu = this.menu;
      this.emitMenu = (name: string): void => ctx.rnInstance.emitDeviceEvent('registeredCallbackFired', name);
      this.showRNMenu = (): void => ctx.devMenu.show();
      context.launchUri = ctx.launchUri;
      context.splash = this.splash;
      context.allowRTL = (allow: boolean): void => {
        try {
          const manager = ctx.rnInstance.getTurboModule<RNOHI18nManager>('I18nManager');
          if (manager !== undefined && manager !== null) {
            manager.allowRTL(allow);
          }
        } catch {
          // Ignore if I18nManager turbo module is unavailable.
        }
      };
      context.forceRTL = (force: boolean): void => {
        try {
          const manager = ctx.rnInstance.getTurboModule<RNOHI18nManager>('I18nManager');
          if (manager !== undefined && manager !== null) {
            manager.forceRTL(force);
          }
        } catch {
          // Ignore if I18nManager turbo module is unavailable.
        }
      };
      const registry = new Registry(ctx, this.createModules(context), context);
      registryRef = registry;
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
