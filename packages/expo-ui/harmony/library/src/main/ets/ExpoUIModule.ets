import { promptAction, window } from '@kit.ArkUI';
import {
  AsyncFunction,
  Events,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
  Props,
  View
} from '@expo-rnoh/expo-modules-core';

interface ToastInputOptions {
  message?: string;
  duration?: number;
  bottom?: number | string;
  showMode?: string;
  backgroundColor?: string;
  textColor?: string;
  alignment?: string;
}

function resolveToastAlignment(value?: string): Alignment | undefined {
  if (value === 'top') return Alignment.Top;
  if (value === 'center') return Alignment.Center;
  if (value === 'bottom') return Alignment.Bottom;
  return undefined;
}

export class ExpoUIModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoUI');
      AsyncFunction('showToast', async (args: Object[]): Promise<boolean> => {
        const rawOptions = args.length > 0 ? args[0] : undefined;
        const input = (rawOptions !== undefined && rawOptions !== null
          ? rawOptions
          : {}) as ToastInputOptions;
        const message = typeof input.message === 'string' ? input.message : '';
        if (message.length === 0) {
          throw new ExpoError('ERR_ARKUI_TOAST', 'Toast message must be a non-empty string.');
        }
        const opts: promptAction.ShowToastOptions = {
          message: message,
          duration: typeof input.duration === 'number' && input.duration > 0 ? input.duration : 2000
        };
        if (input.bottom !== undefined) {
          opts.bottom = input.bottom;
        }
        if (input.showMode === 'topMost') {
          opts.showMode = promptAction.ToastShowMode.TOP_MOST;
        } else if (input.showMode === 'default') {
          opts.showMode = promptAction.ToastShowMode.DEFAULT;
        }
        if (typeof input.backgroundColor === 'string' && input.backgroundColor.length > 0) {
          opts.backgroundColor = input.backgroundColor;
          opts.backgroundBlurStyle = BlurStyle.NONE;
        }
        if (typeof input.textColor === 'string' && input.textColor.length > 0) {
          opts.textColor = input.textColor;
        }
        const align = resolveToastAlignment(input.alignment);
        if (align !== undefined) {
          opts.alignment = align;
        }
        try {
          const win = await window.getLastWindow(this.context.ability);
          win.getUIContext().getPromptAction().showToast(opts);
          return true;
        } catch (error) {
          throw new ExpoError('ERR_ARKUI_TOAST', 'Failed to show toast: ' + String(error));
        }
      });
      View('Control', () => {
        Props(
          'kind',
          'value',
          'min',
          'max',
          'step',
          'label',
          'disabled',
          'glyph',
          'tint',
          'iconSize',
          'choices',
          'is24Hour',
          'trackTint',
          'thumbTint',
          'variant',
          'mode',
          'openGeneration',
          'closeGeneration',
          'disabledIndices',
          'menuJson',
          'longPress',
          'slotId',
          'slotIds',
          'detents',
          'fitToContents',
          'showDragBar',
          'dismissOnBack',
          'dismissOnOutside',
          'dismissOnSwipe',
          'cornerRadius',
          'pageMargin',
          'pageAnimated',
          'offscreenPageLimit',
          'appearance'
        );
        Events(
          'onValueChange',
          'onPress',
          'onDismiss',
          'onOpen',
          'onClose',
          'onPageScroll',
          'onPageScrollStateChanged'
        );
      });
      View('ArkHost', () => {
        Props(
          'treeJson',
          'colorScheme',
          'layoutDirection',
          'matchContentsVertical',
          'matchContentsHorizontal',
          'commandJson'
        );
        Events('onArkEvent', 'onLayoutContent');
      });
    });
  }
}
