import { BusinessError } from '@kit.BasicServicesKit';
import { vibrator } from '@kit.SensorServiceKit';
import {
  AsyncFunction,
  ExpoError,
  Module,
  ModuleDefinition,
  ModuleDefinitionData,
  Name,
} from '@expo-rnoh/expo-modules-core';

interface HapticSpec {
  duration: number;
  effectId: string;
  intensity: number;
  usage: vibrator.Usage;
}

const ERR_PERMISSION_DENIED = 201;
const ERR_CAPABILITY_NOT_SUPPORTED = 801;

const IMPACT_SPECS: Map<string, HapticSpec> = new Map<string, HapticSpec>([
  ['soft', { duration: 8, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 40, usage: 'touch' }],
  ['light', { duration: 12, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 60, usage: 'touch' }],
  ['medium', { duration: 24, effectId: vibrator.HapticFeedback.EFFECT_HARD, intensity: 75, usage: 'touch' }],
  ['heavy', { duration: 40, effectId: vibrator.HapticFeedback.EFFECT_HARD, intensity: 100, usage: 'touch' }],
  ['rigid', { duration: 15, effectId: vibrator.HapticFeedback.EFFECT_SHARP, intensity: 85, usage: 'touch' }],
]);

const NOTICE_SPECS: Map<string, HapticSpec> = new Map<string, HapticSpec>([
  ['success', { duration: 35, effectId: vibrator.HapticFeedback.EFFECT_NOTICE_SUCCESS, intensity: 100, usage: 'notification' }],
  ['warning', { duration: 60, effectId: vibrator.HapticFeedback.EFFECT_NOTICE_WARNING, intensity: 100, usage: 'notification' }],
  ['error', { duration: 90, effectId: vibrator.HapticFeedback.EFFECT_NOTICE_FAILURE, intensity: 100, usage: 'notification' }],
]);

const SELECTION_SPEC: HapticSpec = {
  duration: 10,
  effectId: vibrator.EffectId.EFFECT_CLOCK_TIMER,
  intensity: 60,
  usage: 'touch',
};

const ANDROID_SPECS: Map<string, HapticSpec> = new Map<string, HapticSpec>([
  ['no-haptics', { duration: 0, effectId: '', intensity: 0, usage: 'touch' }],
  ['confirm', { duration: 35, effectId: vibrator.HapticFeedback.EFFECT_NOTICE_SUCCESS, intensity: 100, usage: 'touch' }],
  ['reject', { duration: 90, effectId: vibrator.HapticFeedback.EFFECT_NOTICE_FAILURE, intensity: 100, usage: 'touch' }],
  ['gesture-start', { duration: 12, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 60, usage: 'touch' }],
  ['gesture-end', { duration: 8, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 40, usage: 'touch' }],
  ['toggle-on', { duration: 15, effectId: vibrator.HapticFeedback.EFFECT_SHARP, intensity: 80, usage: 'touch' }],
  ['toggle-off', { duration: 8, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 50, usage: 'touch' }],
  ['clock-tick', { duration: 10, effectId: vibrator.EffectId.EFFECT_CLOCK_TIMER, intensity: 60, usage: 'touch' }],
  ['context-click', { duration: 15, effectId: vibrator.HapticFeedback.EFFECT_SHARP, intensity: 75, usage: 'touch' }],
  ['drag-start', { duration: 24, effectId: vibrator.HapticFeedback.EFFECT_HARD, intensity: 75, usage: 'touch' }],
  ['keyboard-tap', { duration: 10, effectId: vibrator.EffectId.EFFECT_CLOCK_TIMER, intensity: 60, usage: 'touch' }],
  ['keyboard-press', { duration: 12, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 60, usage: 'touch' }],
  ['keyboard-release', { duration: 8, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 40, usage: 'touch' }],
  ['long-press', { duration: 40, effectId: vibrator.HapticFeedback.EFFECT_HARD, intensity: 100, usage: 'touch' }],
  ['virtual-key', { duration: 12, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 60, usage: 'touch' }],
  ['virtual-key-release', { duration: 8, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 40, usage: 'touch' }],
  ['segment-tick', { duration: 10, effectId: vibrator.EffectId.EFFECT_CLOCK_TIMER, intensity: 60, usage: 'touch' }],
  ['segment-frequent-tick', { duration: 5, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 30, usage: 'touch' }],
  ['text-handle-move', { duration: 10, effectId: vibrator.HapticFeedback.EFFECT_SOFT, intensity: 50, usage: 'touch' }],
]);

async function triggerSpec(spec: HapticSpec): Promise<null> {
  if (spec.duration <= 0 && spec.effectId.length === 0) {
    return null;
  }

  const attribute: vibrator.VibrateAttribute = { usage: spec.usage };

  if (spec.effectId.length > 0) {
    let isPresetSupported = false;
    try {
      isPresetSupported = await vibrator.isSupportEffect(spec.effectId);
    } catch (_) {
      isPresetSupported = false;
    }

    if (isPresetSupported) {
      try {
        const preset: vibrator.VibratePreset = {
          type: 'preset',
          effectId: spec.effectId,
          count: 1,
          intensity: spec.intensity,
        };
        await vibrator.startVibration(preset, attribute);
        return null;
      } catch (error) {
        const err = error as BusinessError;
        if (err.code === ERR_PERMISSION_DENIED) {
          throw new ExpoError('ERR_HAPTICS_PERMISSION_DENIED', 'Missing ohos.permission.VIBRATE permission');
        }
        // Fall back to time-based vibration when preset execution fails on specific hardware.
      }
    }
  }

  if (spec.duration > 0) {
    try {
      const timeEffect: vibrator.VibrateTime = {
        type: 'time',
        duration: spec.duration,
      };
      await vibrator.startVibration(timeEffect, attribute);
    } catch (error) {
      const err = error as BusinessError;
      if (err.code === ERR_CAPABILITY_NOT_SUPPORTED) {
        return null;
      }
      if (err.code === ERR_PERMISSION_DENIED) {
        throw new ExpoError('ERR_HAPTICS_PERMISSION_DENIED', 'Missing ohos.permission.VIBRATE permission');
      }
      throw new ExpoError('ERR_HAPTICS_FAILED', `Failed to trigger haptics (code ${err.code}): ${err.message}`);
    }
  }

  return null;
}

async function playFromMap(styles: Map<string, HapticSpec>, args: Object[]): Promise<null> {
  const value: Object | undefined = args.length > 0 ? args[0] : undefined;
  if (typeof value !== 'string') {
    throw new ExpoError('ERR_HAPTICS_INVALID_ARGUMENT', 'Invalid haptic feedback style');
  }
  const spec = styles.get(value);
  if (!spec) {
    throw new ExpoError('ERR_HAPTICS_INVALID_ARGUMENT', `Invalid haptic feedback style: ${value}`);
  }
  return await triggerSpec(spec);
}

export class HapticsModule extends Module {
  public override definition(): ModuleDefinitionData {
    return ModuleDefinition(() => {
      Name('ExpoHaptics');
      AsyncFunction('impactAsync', (args: Object[]) => playFromMap(IMPACT_SPECS, args));
      AsyncFunction('notificationAsync', (args: Object[]) => playFromMap(NOTICE_SPECS, args));
      AsyncFunction('selectionAsync', () => triggerSpec(SELECTION_SPEC));
      AsyncFunction('performHapticsAsync', (args: Object[]) => playFromMap(ANDROID_SPECS, args));
    });
  }
}
