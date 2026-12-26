import {
  Events,
  Function,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnCreate,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

class Change {
  public key: string;
  public value: Object | null;
  constructor(key: string, value: Object | null) {
    this.key = key;
    this.value = value;
  }
}

export class BrownfieldStateModule extends Module {
  private values: Map<string, Object> = new Map();
  private set = (key: string, value: Object): void => {
    this.values.set(key, value);
    this.sendEvent('changed', new Change(key, value));
  };

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoBrownfieldStateModule');
      Events('onKeyRecreated', 'changed');
      OnCreate(() => {
        this.appContext.ability.eventHub.on('expoBrownfieldSet', this.set);
      });
      OnDestroy(() => {
        this.appContext.ability.eventHub.off('expoBrownfieldSet', this.set);
        this.values.clear();
      });
      Function('readState', (args: Object[]) => this.values.get(args[0] as string) ?? null);
      Function('writeState', (args: Object[]) => {
        const key = args[0] as string;
        this.set(key, args[1]);
        this.appContext.ability.eventHub.emit('expoBrownfieldState', new Change(key, args[1]));
        return null;
      });
      Function('deleteSharedState', (args: Object[]) => {
        const key = args[0] as string;
        this.values.delete(key);
        this.sendEvent('onKeyRecreated', new Change(key, null));
        return null;
      });
    });
  }
}
