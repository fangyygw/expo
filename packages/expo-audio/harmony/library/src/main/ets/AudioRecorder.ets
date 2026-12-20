import { audio } from '@kit.AudioKit';
import { deviceInfo } from '@kit.BasicServicesKit';
import { media } from '@kit.MediaKit';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { util } from '@kit.ArkTS';
import { ExpoError, ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

class RecorderInput {
  public uid: string;
  public name: string;
  public type: string;
  constructor(device: audio.AudioDeviceDescriptor) {
    this.uid = String(device.id);
    this.type = String(device.deviceType);
    this.name = device.displayName || device.name || this.type;
  }
}

function inputs(): audio.AudioDeviceDescriptors {
  return audio.getAudioManager().getRoutingManager().getDevicesSync(audio.DeviceFlag.INPUT_DEVICES_FLAG);
}

interface Options {
  directory?: string;
  numberOfChannels?: number;
  bitRate?: number;
  sampleRate?: number;
}

class Capture {
  public id: number;
  public uri: string;
  constructor(id: number, path: string) {
    this.id = id;
    this.uri = fileUri.getUriFromPath(path);
  }
}

export function bindRecorder(module: ExpoModule, context: ExpoModuleContext): void {
  module.syncMethods.set('getAvailableInputs', (args: Object[]) => {
    context.resources.get(args[0] as number, 'recorder');
    return inputs().map((input: audio.AudioDeviceDescriptor) => new RecorderInput(input));
  });
  module.methods.set('getCurrentInput', async (args: Object[]) => {
    const recorder = context.resources.get(args[0] as number, 'recorder') as media.AVRecorder;
    let input: audio.AudioDeviceDescriptor | undefined = undefined;
    try {
      const info = await recorder.getCurrentAudioCapturerInfo();
      input = info.deviceDescriptors[0];
    } catch (error) {
      console.warn('getCurrentAudioCapturerInfo fallback: ' + (error as Error).message);
    }
    if (!input) {
      const available = inputs();
      input = available[0];
    }
    if (!input) throw new ExpoError('ERR_AUDIO_INPUT', 'No active audio input');
    return new RecorderInput(input);
  });
  module.methods.set('setInput', async (args: Object[]): Promise<undefined> => {
    context.resources.get(args[0] as number, 'recorder');
    const input = inputs().find((device: audio.AudioDeviceDescriptor) => String(device.id) === args[1]);
    if (!input) throw new ExpoError('ERR_AUDIO_INPUT', 'Unknown audio input ID');
    if (deviceInfo.sdkApiVersion < 26 || !canIUse('SystemCapability.Multimedia.Audio.DeviceEnhance')) {
      throw new ExpoError('ERR_UNAVAILABLE', 'Audio input selection requires DeviceEnhance on API 26');
    }
    await audio.getAudioManager().getDeviceEnhanceManager().selectInputDevice(input);
    return undefined;
  });
  module.methods.set('prepareRecorder', async (args: Object[]) => {
    const opts: Options = (args[0] as Options | undefined) ?? {};
    const baseDir = opts.directory === 'document' ? context.ability.filesDir : context.ability.cacheDir;
    const path = baseDir + '/' + util.generateRandomUUID(true) + '.m4a';
    const recorder = await media.createAVRecorder();
    const file = fs.openSync(path, fs.OpenMode.CREATE | fs.OpenMode.READ_WRITE);
    try {
      const profile: media.AVRecorderProfile = {
        fileFormat: media.ContainerFormatType.CFT_MPEG_4A,
        audioCodec: media.CodecMimeType.AUDIO_AAC,
        audioChannels: opts.numberOfChannels ?? 1,
        audioSampleRate: opts.sampleRate ?? 44100,
        audioBitrate: opts.bitRate ?? 128000
      };
      await recorder.prepare({
        audioSourceType: media.AudioSourceType.AUDIO_SOURCE_TYPE_MIC,
        profile: profile,
        url: 'fd://' + file.fd
      });
    } catch (error) {
      try {
        await recorder.release();
      } catch (releaseError) {
        console.warn((releaseError as Error).message);
      }
      try {
        fs.closeSync(file);
      } catch (closeError) {
        console.warn((closeError as Error).message);
      }
      try {
        fs.unlinkSync(path);
      } catch (unlinkError) {
        console.warn((unlinkError as Error).message);
      }
      throw error as Error;
    }
    const id = context.resources.retain('recorder', recorder, () => {
      recorder.release().finally(() => {
        try {
          fs.closeSync(file);
        } catch (closeError) {
          console.warn((closeError as Error).message);
        }
      }).catch((err: Error) => console.warn(err.message));
    });
    return new Capture(id, path);
  });
  module.methods.set('recordingCommand', async (args: Object[]): Promise<null> => {
    const id = args[0] as number;
    const recorder = context.resources.get(id, 'recorder') as media.AVRecorder;
    const cmd = args[1] as string;
    switch (cmd) {
      case 'start':
        await recorder.start();
        break;
      case 'pause':
        if (recorder.state === 'started') {
          await recorder.pause();
        }
        break;
      case 'resume':
        if (recorder.state === 'paused') {
          await recorder.resume();
        }
        break;
      case 'stop':
        if (recorder.state === 'started' || recorder.state === 'paused') {
          await recorder.stop();
        }
        break;
      default:
        throw new ExpoError('ERR_AUDIO_OPERATION', 'Unknown recorder command');
    }
    return null;
  });
}
