import { window } from '@kit.ArkUI';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

export class KeepAwakeModule extends ExpoModule {
  public name: string = 'ExpoKeepAwake';
  private tags: Set<string> = new Set();
  private pending: Promise<void> = Promise.resolve();
  private owner: window.Window | undefined = undefined;
  private wasActive: boolean = false;

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('activate', (args: Object[]) => this.enqueue(args[0], true));
    this.methods.set('deactivate', (args: Object[]) => this.enqueue(args[0], false));
    this.methods.set('isActivated', async (): Promise<boolean> => {
      await this.pending;
      return this.tags.size > 0;
    });
  }

  private async enqueue(value: Object, active: boolean): Promise<null> {
    if (typeof value !== 'string') {
      throw new ExpoError('ERR_KEEP_AWAKE_TAG', 'Expected a string tag');
    }
    const tag: string = value;
    const task = this.pending.then(() => this.update(tag, active));
    this.pending = task.catch(() => {});
    await task;
    return null;
  }

  private async update(tag: string, active: boolean): Promise<void> {
    if (active) {
      if (this.tags.size === 0) {
        const host = await window.getLastWindow(this.context.ability);
        this.wasActive = host.getWindowProperties().isKeepScreenOn;
        await host.setWindowKeepScreenOn(true);
        this.owner = host;
      }
      this.tags.add(tag);
    } else if (this.tags.has(tag)) {
      if (this.tags.size === 1 && this.owner) {
        await this.owner.setWindowKeepScreenOn(this.wasActive);
        this.owner = undefined;
      }
      this.tags.delete(tag);
    }
  }

  public override destroy(): void {
    this.pending.then(async () => {
      if (this.owner) {
        await this.owner.setWindowKeepScreenOn(this.wasActive);
      }
    }).catch((error: Error) => console.warn(error.message));
  }
}
