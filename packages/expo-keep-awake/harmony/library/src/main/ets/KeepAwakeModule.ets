import { window } from '@kit.ArkUI';
import { BusinessError } from '@kit.BasicServicesKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  OnAppEntersBackground,
  OnAppEntersForeground,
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
  private windowApplied: boolean = false;
  private isBackground: boolean = false;
  private destroyed: boolean = false;

  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoKeepAwake');
      AsyncFunction('activate', (args: Object[]) => this.enqueue(args.length > 0 ? args[0] : undefined, true));
      AsyncFunction('deactivate', (args: Object[]) => this.enqueue(args.length > 0 ? args[0] : undefined, false));
      AsyncFunction('isActivated', async (): Promise<boolean> => {
        await this.pending;
        return this.tags.size > 0;
      });
      OnAppEntersBackground((): void => {
        this.enqueueLifecycle(async (): Promise<void> => {
          this.isBackground = true;
          if (this.windowApplied) {
            await this.restoreWindow();
          }
        });
      });
      OnAppEntersForeground((): void => {
        this.enqueueLifecycle(async (): Promise<void> => {
          this.isBackground = false;
          if (!this.destroyed && this.tags.size > 0 && !this.windowApplied) {
            await this.applyWindow(false);
          }
        });
      });
      OnDestroy((): void => {
        this.destroyed = true;
        this.pending
          .then(async (): Promise<void> => {
            this.tags.clear();
            if (this.windowApplied) {
              await this.restoreWindow();
            }
          })
          .catch((error: Error) => console.warn(error.message));
      });
    });
  }

  private enqueueLifecycle(action: () => Promise<void>): void {
    const task = this.pending.then(() => action());
    this.pending = task.catch((error: Error) => {
      console.warn(error.message);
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

  private async applyWindow(throwOnError: boolean): Promise<void> {
    try {
      const host = await window.getLastWindow(this.context.ability);
      this.wasActive = host.getWindowProperties().isKeepScreenOn;
      await host.setWindowKeepScreenOn(true);
      this.owner = host;
      this.windowApplied = true;
    } catch (error) {
      this.windowApplied = false;
      if (throwOnError) {
        throw new ExpoError('ERR_KEEP_AWAKE', formatError('Failed to activate keep awake', error));
      }
      console.warn(formatError('Failed to activate keep awake', error));
    }
  }

  private async restoreWindow(): Promise<void> {
    const target = this.owner;
    const restoreState = this.wasActive;
    this.owner = undefined;
    this.windowApplied = false;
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
  }

  private async update(tag: string, active: boolean): Promise<void> {
    if (this.destroyed) {
      return;
    }
    if (active) {
      if (!this.windowApplied && !this.isBackground) {
        await this.applyWindow(true);
      }
      this.tags.add(tag);
    } else if (this.tags.has(tag)) {
      this.tags.delete(tag);
      if (this.tags.size === 0 && this.windowApplied) {
        await this.restoreWindow();
      }
    }
  }
}
