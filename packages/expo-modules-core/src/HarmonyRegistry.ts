import { NativeModule } from './polyfill/CoreModule';

type Descriptor = {
  name: string;
  constants: Record<string, unknown>;
  methods: string[];
  syncMethods: string[];
};

export interface HarmonyBridge {
  describe(): string;
  uuid(): string;
  releaseObject(id: number): void;
  viewConfigs(): string;
  directories(): string;
  invoke(name: string, method: string, args: string): Promise<string>;
  invokeSync(name: string, method: string, args: string): string;
  observe(name: string, event: string, active: boolean): void;
}

type Subscribe = (name: string, callback: (value: unknown) => void) => { remove(): void };

function decode(response: string) {
  const { value, code, error } = JSON.parse(response);
  if (code) throw Object.assign(new Error(error), { code });
  return value;
}

class HarmonyModule extends NativeModule<Record<string, (value: unknown) => void>> {
  private subscriptions = new Map<string, { remove(): void }>();

  constructor(
    private bridge: HarmonyBridge,
    private subscribe: Subscribe,
    descriptor: Descriptor
  ) {
    super();
    const { name, constants, methods, syncMethods } = descriptor;
    this.__expo_module_name__ = name;
    const define = (key: string, value: unknown) => {
      if (key in this) throw new Error(`Duplicate Expo export: ${name}.${key}`);
      Object.defineProperty(this, key, { value, enumerable: true, configurable: true });
    };
    for (const [key, value] of Object.entries(constants)) define(key, value);
    for (const key of methods) {
      define(key, async (...args: unknown[]) =>
        decode(await bridge.invoke(name, key, JSON.stringify(args)))
      );
    }
    for (const key of syncMethods) {
      define(key, (...args: unknown[]) =>
        decode(bridge.invokeSync(name, key, JSON.stringify(args)))
      );
    }
  }

  override startObserving(event: string) {
    const name = this.__expo_module_name__!;
    const sub = this.subscribe(`expo:${name}:${event}`, (value) => this.emit(event, value));
    try {
      this.bridge.observe(name, event, true);
      this.subscriptions.set(event, sub);
    } catch (error) {
      sub.remove();
      this.subscriptions.delete(event);
      super.removeAllListeners(event);
      throw error;
    }
  }

  override stopObserving(event: string) {
    if (!this.subscriptions.has(event)) return;
    this.subscriptions.get(event)?.remove();
    this.subscriptions.delete(event);
    this.bridge.observe(this.__expo_module_name__!, event, false);
  }
}

export function createHarmonyRegistry(bridge: HarmonyBridge, subscribe: Subscribe) {
  const modules: Record<string, HarmonyModule> = Object.create(null);
  const descriptors: Descriptor[] = JSON.parse(bridge.describe());
  for (const descriptor of descriptors) {
    if (descriptor.name in modules) throw new Error('Duplicate Expo module: ' + descriptor.name);
    modules[descriptor.name] = new HarmonyModule(bridge, subscribe, descriptor);
  }
  return modules;
}
