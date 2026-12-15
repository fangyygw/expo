import { vibrator } from '@kit.SensorServiceKit';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

const IMPACT: Record<string, number> = { 'soft': 8, 'light': 12, 'rigid': 15, 'medium': 24, 'heavy': 40 };
const NOTICE: Record<string, number> = { 'success': 35, 'warning': 60, 'error': 90 };
const ANDROID: Record<string, number> = {
  'no-haptics': 0, 'confirm': 35, 'reject': 90, 'gesture-start': 12, 'gesture-end': 8,
  'toggle-on': 15, 'toggle-off': 8, 'clock-tick': 10, 'context-click': 15, 'drag-start': 24,
  'keyboard-tap': 10, 'keyboard-press': 12, 'keyboard-release': 8, 'long-press': 40,
  'virtual-key': 12, 'virtual-key-release': 8, 'segment-tick': 10, 'segment-frequent-tick': 5,
  'text-handle-move': 10
};

async function play(styles: Record<string, number>, value: Object): Promise<null> {
  if (typeof value !== 'string' || typeof styles[value] !== 'number') {
    throw new ExpoError('ERR_HAPTICS_INVALID_ARGUMENT', 'Invalid haptic feedback style');
  }
  const duration = styles[value];
  if (duration > 0) {
    await vibrator.startVibration({ type: 'time', duration: duration }, { usage: 'touch' });
  }
  return null;
}

export class HapticsModule extends ExpoModule {
  public name: string = 'ExpoHaptics';

  constructor(context: ExpoModuleContext) {
    super(context);
    this.methods.set('impactAsync', (args: Object[]) => play(IMPACT, args[0]));
    this.methods.set('notificationAsync', (args: Object[]) => play(NOTICE, args[0]));
    this.methods.set('selectionAsync', () => play(ANDROID, 'clock-tick'));
    this.methods.set('performHapticsAsync', (args: Object[]) => play(ANDROID, args[0]));
  }
}
