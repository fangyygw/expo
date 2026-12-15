import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class Change {
  public key: string;
  public value: Object | null;
  constructor(key: string, value: Object | null) {
    this.key = key;
    this.value = value;
  }
}

export class BrownfieldStateModule extends ExpoModule {
  public name: string = 'ExpoBrownfieldStateModule';
  private values: Map<string,Object> = new Map();
  constructor(context: ExpoModuleContext) {
    super(context);
    this.syncMethods.set('readState',(args: Object[]) => this.values.get(args[0] as string) ?? null);
    this.syncMethods.set('writeState',(args: Object[]) => {
      const key = args[0] as string;
      this.set(key,args[1]);
      context.ability.eventHub.emit('expoBrownfieldState',new Change(key,args[1]));
      return null;
    });
    this.syncMethods.set('deleteSharedState',(args: Object[]) => {
      const key = args[0] as string;
      this.values.delete(key);
      this.sendEvent('onKeyRecreated', new Change(key,null));
      return null;
    });
    context.ability.eventHub.on('expoBrownfieldSet',this.set);
  }
  private set = (key: string, value: Object): void => {
    this.values.set(key,value);
    this.sendEvent('changed',new Change(key,value));
  };
  public override destroy(): void {
    this.context.ability.eventHub.off('expoBrownfieldSet',this.set);
    this.values.clear();
  }
}
