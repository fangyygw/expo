import {
  Class,
  Constructor1,
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnCreate,
  OnDestroy,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';

class ChangePayload {
  public value: Object | null;

  constructor(value: Object | null) {
    this.value = value;
  }
}

class KeyPayload {
  public key: string;

  constructor(key: string) {
    this.key = key;
  }
}

class HostStateChange {
  public key: string;
  public value: Object | null;

  constructor(key: string, value: Object | null) {
    this.key = key;
    this.value = value;
  }
}

export class ExpoSharedState extends SharedObject {
  public readonly key: string;
  private value: Object | null = null;
  private onSetFromJS: (key: string, value: Object | null) => void;
  private onNotifyRecreated: (key: string) => void;

  constructor(
    key: string,
    onSetFromJS: (key: string, value: Object | null) => void,
    onNotifyRecreated: (key: string) => void
  ) {
    super();
    this.__expo_module_name__ = 'ExpoBrownfieldStateModule';
    this.__expo_class_name__ = 'SharedState';
    this.key = key;
    this.onSetFromJS = onSetFromJS;
    this.onNotifyRecreated = onNotifyRecreated;
  }

  public get(): Object | null {
    return this.value;
  }

  public set(newValue: Object | null): void {
    this.value = newValue;
    this.emit('change', new ChangePayload(newValue));
    this.onSetFromJS(this.key, newValue);
    this.onNotifyRecreated(this.key);
  }

  public applyFromHost(newValue: Object | null): void {
    this.value = newValue;
    this.emit('change', new ChangePayload(newValue));
    this.onNotifyRecreated(this.key);
  }
}

export class BrownfieldStateModule extends Module {
  private registry: Map<string, ExpoSharedState> = new Map();
  private deletedKeys: Set<string> = new Set();

  private createState(key: string): ExpoSharedState {
    return new ExpoSharedState(
      key,
      (stateKey: string, value: Object | null) => {
        this.appContext.ability.eventHub.emit(
          'expoBrownfieldState',
          new HostStateChange(stateKey, value)
        );
      },
      (stateKey: string) => {
        this.maybeNotifyKeyRecreated(stateKey);
      }
    );
  }

  private getOrCreate(key: string): ExpoSharedState {
    const existing = this.registry.get(key);
    if (existing !== undefined) {
      return existing;
    }
    const created = this.createState(key);
    this.registry.set(key, created);
    return created;
  }

  private maybeNotifyKeyRecreated(key: string): void {
    if (!this.deletedKeys.has(key)) {
      return;
    }
    this.deletedKeys.delete(key);
    this.sendEvent('onKeyRecreated', new KeyPayload(key));
  }

  private handleHostSet = (key: string, value: Object): void => {
    const normalized: Object | null = value === undefined ? null : value;
    this.getOrCreate(key).applyFromHost(normalized);
  };

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBrownfieldStateModule');
      Events('onKeyRecreated');

      Class('SharedState', () => {
        Constructor1<string>((key: string): Object => this.createState(key));
        Function('get', (args: Object[]): Object | null => {
          const state = args[0] as ExpoSharedState;
          return state.get();
        });
        Function('set', (args: Object[]): null => {
          const state = args[0] as ExpoSharedState;
          const next: Object | null = args.length > 1 && args[1] !== undefined ? args[1] : null;
          state.set(next);
          return null;
        });
      });

      OnCreate(() => {
        this.appContext.ability.eventHub.on('expoBrownfieldSet', this.handleHostSet);
      });

      OnDestroy(() => {
        this.appContext.ability.eventHub.off('expoBrownfieldSet', this.handleHostSet);
        this.registry.clear();
        this.deletedKeys.clear();
      });

      Function('getSharedState', (args: Object[]): Object => {
        return this.getOrCreate(args[0] as string);
      });

      Function('deleteSharedState', (args: Object[]): Object | null => {
        const key = args[0] as string;
        this.deletedKeys.add(key);
        const prev = this.registry.get(key);
        this.registry.delete(key);
        return prev !== undefined ? prev.get() : null;
      });
    });
  }
}
