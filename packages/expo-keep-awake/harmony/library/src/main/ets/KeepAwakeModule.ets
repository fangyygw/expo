import { window } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnDestroy,
} from '@expo-rnoh/expo-modules-core';

function formatError(prefix: string, error: Object): string {
  const err = error as BusinessError;
  const code = err?.code;
  const message = err?.message;
  if (code !== undefined && message) {
    return `${prefix} (${code}): ${message}`;
  }
  if (message) {
    return `${prefix}: ${message}`;
  }
  return prefix;
}

export class KeepAwakeModule extends Module {
  private tags: Set<string> = new Set();
  private pending: Promise<void> = Promise.resolve();
  private owner: window.Window | undefined = undefined;
  private wasActive: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoKeepAwake');
      AsyncFunction('activate', (args: Object[]) => this.enqueue(args.length > 0 ? args[0] : undefined, true));
      AsyncFunction('deactivate', (args: Object[]) => this.enqueue(args.length > 0 ? args[0] : undefined, false));
      AsyncFunction('isActivated', async (): Promise<boolean> => {
        await this.pending;
        return this.tags.size > 0;
      });
      OnDestroy(() => {
        this.pending
          .then(async () => {
            const target = this.owner;
            const restoreState = this.wasActive;
            this.owner = undefined;
            this.tags.clear();
            if (target) {
              await target.setWindowKeepScreenOn(restoreState);
            }
          })
          .catch((error: Error) => console.warn(error.message));
      });
    });
  }

  private async enqueue(value: Object | undefined, active: boolean): Promise<null> {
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
        try {
          const host = await window.getLastWindow(this.context.ability);
          this.wasActive = host.getWindowProperties().isKeepScreenOn;
          await host.setWindowKeepScreenOn(true);
          this.owner = host;
        } catch (error) {
          throw new ExpoError('ERR_KEEP_AWAKE', formatError('Failed to activate keep awake', error));
        }
      }
      this.tags.add(tag);
    } else if (this.tags.has(tag)) {
      if (this.tags.size === 1) {
        const target = this.owner;
        const restoreState = this.wasActive;
        this.owner = undefined;
        this.tags.delete(tag);
        if (target) {
          try {
            await target.setWindowKeepScreenOn(restoreState);
          } catch (_error) {
            try {
              const fallback = await window.getLastWindow(this.context.ability);
              await fallback.setWindowKeepScreenOn(restoreState);
            } catch (_fallbackError) {
              // Window is already gone; internal state has been cleaned up.
            }
          }
        }
      } else {
        this.tags.delete(tag);
      }
    }
  }
}
