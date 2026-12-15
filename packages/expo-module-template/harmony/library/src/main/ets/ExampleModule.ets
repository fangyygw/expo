import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class ExampleModule extends ExpoModule {
  public name: string = 'ExampleModule';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('helloAsync', async (): Promise<string> => 'Hello from HarmonyOS');
  }
}
