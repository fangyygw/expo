import {
  AndroidConfig,
  ConfigPlugin,
  IOSConfig,
  createRunOncePlugin,
  withInfoPlist,
  withAndroidManifest,
  withHarmonyModuleJson5,
  withHarmonyPermissions,
} from 'expo/config-plugins';

const pkg = require('../../package.json');

const MICROPHONE_USAGE = 'Allow $(PRODUCT_NAME) to access your microphone';
const PLAYBACK_SERVICE_NAME = 'expo.modules.audio.service.AudioControlsService';
const RECORDING_SERVICE_NAME = 'expo.modules.audio.service.AudioRecordingService';

export type Props = {
  /**
   * A string to set the `NSMicrophoneUsageDescription` permission message, or `false` to disable.
   * @default "Allow $(PRODUCT_NAME) to access your microphone"
   * @platform ios
   */
  microphonePermission?: string | false;
  /**
   * Whether to enable the `RECORD_AUDIO` permission on Android.
   * @default true
   * @platform android
   */
  recordAudioAndroid?: boolean;
  /**
   * Whether to enable background audio recording.
   * @default false
   */
  enableBackgroundRecording?: boolean;
  /**
   * Whether to enable background audio playback.
   * @default true
   */
  enableBackgroundPlayback?: boolean;
};

const withAudio: ConfigPlugin<Props | void> = (
  config,
  {
    microphonePermission,
    recordAudioAndroid = true,
    enableBackgroundRecording = false,
    enableBackgroundPlayback = true,
  } = {}
) => {
  IOSConfig.Permissions.createPermissionsPlugin({
    NSMicrophoneUsageDescription: MICROPHONE_USAGE,
  })(config, {
    NSMicrophoneUsageDescription: microphonePermission,
  });

  if (enableBackgroundRecording || enableBackgroundPlayback) {
    config = withInfoPlist(config, (config) => {
      if (!Array.isArray(config.modResults.UIBackgroundModes)) {
        config.modResults.UIBackgroundModes = [];
      }
      if (!config.modResults.UIBackgroundModes.includes('audio')) {
        config.modResults.UIBackgroundModes.push('audio');
      }
      return config;
    });
  }

  const androidPermissions = [
    recordAudioAndroid !== false && 'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS',
  ];

  if (enableBackgroundRecording) {
    androidPermissions.push('android.permission.POST_NOTIFICATIONS');
  }

  if (enableBackgroundPlayback || enableBackgroundRecording) {
    androidPermissions.push('android.permission.FOREGROUND_SERVICE');
  }

  if (enableBackgroundPlayback) {
    androidPermissions.push('android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK');
  }

  if (enableBackgroundRecording) {
    androidPermissions.push('android.permission.FOREGROUND_SERVICE_MICROPHONE');
  }

  config = AndroidConfig.Permissions.withPermissions(
    config,
    androidPermissions.filter(Boolean) as string[]
  );

  config = withAndroidManifest(config, (config) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);

    const toggleService = (serviceName: string, isEnabled: boolean, serviceDefinition: any) => {
      const existingService = application.service?.find(
        (service) => service.$?.['android:name'] === serviceName
      );

      if (isEnabled) {
        if (!existingService) {
          if (!application.service) application.service = [];
          //@ts-ignore - The ManifestService type is not exported from @expo/config-plugins
          application.service.push(serviceDefinition as any);
        }
      } else {
        if (application.service && existingService) {
          application.service = application.service.filter(
            (service) => service.$?.['android:name'] !== serviceName
          );
        }
      }
    };

    toggleService(PLAYBACK_SERVICE_NAME, enableBackgroundPlayback, {
      $: {
        'android:name': PLAYBACK_SERVICE_NAME,
        'android:exported': 'false',
        'android:foregroundServiceType': 'mediaPlayback',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'androidx.media3.session.MediaSessionService' } }],
        },
      ],
    });

    toggleService(RECORDING_SERVICE_NAME, enableBackgroundRecording, {
      $: {
        'android:name': RECORDING_SERVICE_NAME,
        'android:exported': 'false',
        'android:foregroundServiceType': 'microphone',
      },
    });

    return config;
  });

  const harmonyPermissions: string[] = [];
  if (microphonePermission !== false && recordAudioAndroid !== false) {
    config = withHarmonyModuleJson5(config, (config) => {
      const module = (config.modResults.module ??= {});
      const ability = module.mainElement ?? module.abilities?.[0]?.name ?? 'EntryAbility';
      const requests: Record<string, any>[] = (module.requestPermissions ??= []);
      const name = 'ohos.permission.MICROPHONE';
      const existing = requests.find((entry) => entry.name === name);
      const microphone = existing ?? { name };
      microphone.reason ??= '$string:expo_microphone';
      microphone.usedScene ??= { abilities: [ability], when: 'inuse' };
      if (!existing) requests.push(microphone);
      return config;
    });
  }
  if (enableBackgroundPlayback || enableBackgroundRecording) {
    harmonyPermissions.push('ohos.permission.KEEP_BACKGROUND_RUNNING');
  }
  if (harmonyPermissions.length > 0) {
    config = withHarmonyPermissions(config, harmonyPermissions);
  }
  if (enableBackgroundPlayback || enableBackgroundRecording) {
    config = withHarmonyModuleJson5(config, (config) => {
      const abilities: Record<string, any>[] = config.modResults?.module?.abilities ?? [];
      const mainElement = config.modResults?.module?.mainElement;
      const entryAbility =
        abilities.find((a) => a.name === mainElement) ?? abilities[0];
      if (entryAbility) {
        const modes: string[] = (entryAbility.backgroundModes ??= []);
        if (enableBackgroundPlayback && !modes.includes('audioPlayback')) {
          modes.push('audioPlayback');
        }
        if (enableBackgroundRecording && !modes.includes('audioRecording')) {
          modes.push('audioRecording');
        }
      }
      return config;
    });
  }

  return config;
};

export default createRunOncePlugin(withAudio, pkg.name, pkg.version);
