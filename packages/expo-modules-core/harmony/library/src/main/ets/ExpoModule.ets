import { common, Want } from '@kit.AbilityKit';
import {
  ExpoError,
  IdAllocator,
  SharedObjectEventEmitter,
  SharedObjectHostContext,
  SharedObjectRegistry,
} from './SharedObject';

export { ExpoError };

class Resource {
  public value: Object;
  public type: string;
  public dispose: () => void;

  constructor(type: string, value: Object, dispose: () => void) {
    this.type = type;
    this.value = value;
    this.dispose = dispose;
  }
}

export class ExpoResources implements IdAllocator {
  public views: Map<string, ExpoCallback> = new Map();
  private objects: Map<number, Resource> = new Map();
  private next: number = 1;
  private destroyed: boolean = false;

  public allocateId(): number {
    if (this.destroyed) {
      throw new ExpoError('ERR_MODULE_DESTROYED', 'The native runtime was destroyed');
    }
    return this.next++;
  }

  public retain(type: string, value: Object, dispose: () => void): number {
    let id: number;
    try {
      id = this.allocateId();
    } catch (error) {
      dispose();
      throw error as Error;
    }
    this.objects.set(id, new Resource(type, value, dispose));
    return id;
  }

  public get(id: number, type: string): Object {
    const entry = this.objects.get(id);
    if (!entry || entry.type !== type) {
      throw new ExpoError('ERR_INVALID_SHARED_OBJECT', 'Missing or released ' + type);
    }
    return entry.value;
  }

  public release(id: number): void {
    const entry = this.objects.get(id);
    if (entry) {
      this.objects.delete(id);
      try {
        entry.dispose();
      } catch (error) {
        console.warn((error as Error).message);
      }
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.views.clear();
    this.objects.forEach((_, id: number) => this.release(id));
  }
}

export class ExpoViewConfig {
  public commands: string[] = [];
  public validAttributes: Record<string, boolean> = {};
  public directEventTypes: Record<string, Record<string, string>> = {};

  constructor(props: string[], events: string[], commands: string[] = []) {
    this.commands = commands;
    props.forEach((key: string) => {
      this.validAttributes[key] = true;
    });
    events.forEach((event: string) => {
      this.validAttributes[event] = true;
      const info: Record<string, string> = { 'registrationName': event };
      const directEventName =
        event.startsWith('on') && event.length > 2
          ? 'top' + event.substring(2)
          : 'top' + event.charAt(0).toUpperCase() + event.substring(1);
      this.directEventTypes[directEventName] = info;
    });
  }
}

export const resourcesByAbility: WeakMap<common.UIAbilityContext, ExpoResources> = new WeakMap();
export const sharedObjectsByAbility: WeakMap<common.UIAbilityContext, SharedObjectRegistry> =
  new WeakMap();

export class ExpoModuleContext implements SharedObjectHostContext {
  public appState: string = 'inactive';
  public observing: Set<string> = new Set();
  public resources: ExpoResources = new ExpoResources();
  public sharedObjects: SharedObjectRegistry = new SharedObjectRegistry(this.resources);
  public menu: (items: string[] | null) => void = () => {};
  public splash: (visible: boolean, duration: number) => void = () => {};
  public allowRTL: (allow: boolean) => void = (): void => {};
  public forceRTL: (force: boolean) => void = (): void => {};
  public launchUri: string | undefined = undefined;
  public ability: common.UIAbilityContext;
  public emit: (name: string, payload: Object) => void;
  public emitModuleEvent: ((moduleName: string, eventName: string, payload: Object) => void) | null = null;
  public emitSharedObjectEvent: SharedObjectEventEmitter | null = null;

  public registerFont: (name: string, path: string) => void;

  public sendModuleEvent(moduleName: string, eventName: string, payload: Object): void {
    if (this.emitModuleEvent !== null && this.emitModuleEvent !== undefined) {
      this.emitModuleEvent(moduleName, eventName, payload);
    } else {
      this.emit('expo:' + moduleName + ':' + eventName, payload);
    }
  }

  constructor(
    ability: common.UIAbilityContext,
    emit: (name: string, payload: Object) => void,
    registerFont: (name: string, path: string) => void
  ) {
    this.registerFont = registerFont;
    this.ability = ability;
    resourcesByAbility.set(ability, this.resources);
    sharedObjectsByAbility.set(ability, this.sharedObjects);
    this.emit = emit;
  }
}

export type ExpoCallback = (args: Object[]) => Promise<Object | null | undefined>;
export type ExpoSyncCallback = (args: Object[]) => Object | null | undefined;
export type ExpoPropertyGetter = (args: Object[]) => Object | null | undefined;
export type ExpoPropertySetter = (args: Object[]) => void;

export class ExpoPropertyDefinition {
  public getter: ExpoPropertyGetter;
  public setter: ExpoPropertySetter | null;

  constructor(getter: ExpoPropertyGetter, setter: ExpoPropertySetter | null = null) {
    this.getter = getter;
    this.setter = setter;
  }
}

export class ExpoClassDefinition {
  public name: string;
  public isSharedRef: boolean;
  public constructorFn: ExpoSyncCallback | null = null;
  public constants: Record<string, Object> = {};
  public properties: Map<string, ExpoPropertyDefinition> = new Map();
  public methods: Map<string, ExpoCallback> = new Map();
  public syncMethods: Map<string, ExpoSyncCallback> = new Map();
  public staticMethods: Map<string, ExpoCallback> = new Map();
  public staticSyncMethods: Map<string, ExpoSyncCallback> = new Map();
  public events: string[] = [];

  constructor(name: string, isSharedRef: boolean = false) {
    this.name = name;
    this.isSharedRef = isSharedRef;
  }
}

export abstract class ExpoModule {
  public onAppStateChange?(state: string): void;
  public abstract name: string;
  public views: Record<string, ExpoViewConfig> = {};
  public constants: Record<string, Object> = {};
  public properties: Map<string, ExpoPropertyDefinition> = new Map();
  public classes: Map<string, ExpoClassDefinition> = new Map();
  public methods: Map<string, ExpoCallback> = new Map();
  public syncMethods: Map<string, ExpoSyncCallback> = new Map();
  protected context: ExpoModuleContext;

  constructor(context: ExpoModuleContext) {
    this.context = context;
  }

  public initializeModule(): void {}
  public observe(event: string, active: boolean): void {}
  public onWant(want: Want): void {}
  public onURL(url: string): void {}
  public destroy(): void {}

  protected sendEvent(event: string, payload: Object): void {
    this.context.sendModuleEvent(this.name, event, payload);
  }
}

// RNOH resolves asset:// relative to its assetsDest, while RAWFILE addresses the HAP root.
export function rawAssetPath(uri: string): string {
  const relative = new RegExp('^asset:', 'i').test(uri);
  const doubleSlashIndex = uri.indexOf('://');
  let withoutScheme: string;
  if (doubleSlashIndex !== -1) {
    withoutScheme = uri.substring(doubleSlashIndex + 3);
  } else {
    const colonIndex = uri.indexOf(':');
    withoutScheme = colonIndex !== -1 ? uri.substring(colonIndex + 1) : uri;
  }
  const parts = withoutScheme.split(new RegExp('[?#]'));
  const source = parts.length > 0 ? parts[0] : '';
  let decoded: string;
  try {
    decoded = decodeURIComponent(source);
  } catch (error) {
    throw new ExpoError('ERR_ASSET_URI', 'Invalid asset URI');
  }
  const trimmed = decoded.replace(new RegExp('^/+'), '');
  const stripped = trimmed.replace(new RegExp('^rawfile/+', 'i'), '');
  const path = stripped.replace(new RegExp('^/+'), '');
  if (!path || path.split('/').includes('..')) {
    throw new ExpoError('ERR_ASSET_URI', 'Invalid asset URI');
  }
  return relative ? 'assets/' + path : path;
}
