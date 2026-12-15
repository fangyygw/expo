import { common, Want } from '@kit.AbilityKit';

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

export class ExpoResources {
  public views: Map<string, ExpoCallback> = new Map();
  private objects: Map<number, Resource> = new Map();
  private next: number = 1;
  private destroyed: boolean = false;

  public retain(type: string, value: Object, dispose: () => void): number {
    if (this.destroyed) {
      dispose();
      throw new ExpoError('ERR_MODULE_DESTROYED', 'The native runtime was destroyed');
    }
    const id = this.next++;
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
      this.directEventTypes['top' + event.substring(2)] = info;
    });
  }
}

export const resourcesByAbility: WeakMap<common.UIAbilityContext, ExpoResources> = new WeakMap();

export class ExpoModuleContext {
  public appState: string = 'inactive';
  public observing: Set<string> = new Set();
  public resources: ExpoResources = new ExpoResources();
  public menu: (items: string[] | null) => void = () => {};
  public splash: (visible: boolean, duration: number) => void = () => {};
  public launchUri: string | undefined = undefined;
  public ability: common.UIAbilityContext;
  public emit: (name: string, payload: Object) => void;

  public registerFont: (name: string, path: string) => void;

  constructor(
    ability: common.UIAbilityContext,
    emit: (name: string, payload: Object) => void,
    registerFont: (name: string, path: string) => void
  ) {
    this.registerFont = registerFont;
    this.ability = ability;
    resourcesByAbility.set(ability, this.resources);
    this.emit = emit;
  }
}

export class ExpoError extends Error {
  public code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export type ExpoCallback = (args: Object[]) => Promise<Object | null | undefined>;
export type ExpoSyncCallback = (args: Object[]) => Object | null;

export abstract class ExpoModule {
  public onAppStateChange?(state: string): void;
  public abstract name: string;
  public views: Record<string, ExpoViewConfig> = {};
  public constants: Record<string, Object> = {};
  public methods: Map<string, ExpoCallback> = new Map();
  public syncMethods: Map<string, ExpoSyncCallback> = new Map();
  protected context: ExpoModuleContext;

  constructor(context: ExpoModuleContext) {
    this.context = context;
  }

  public observe(event: string, active: boolean): void {}
  public onWant(want: Want): void {}
  public onURL(url: string): void {}
  public destroy(): void {}

  protected sendEvent(event: string, payload: Object): void {
    this.context.emit('expo:' + this.name + ':' + event, payload);
  }
}

// RNOH resolves asset:// relative to its assetsDest, while RAWFILE addresses the HAP root.
export function rawAssetPath(uri: string): string {
  const relative = uri.startsWith('asset://');
  const source = uri.substring(uri.indexOf('://') + 3).split(/[?#]/)[0];
  const path = decodeURIComponent(source.replace(/^RAWFILE\//, '')).replace(/^\/+/, '');
  if (!path || path.split('/').includes('..')) {
    throw new ExpoError('ERR_ASSET_URI', 'Invalid bundled asset path');
  }
  return relative ? 'assets/' + path : path;
}
