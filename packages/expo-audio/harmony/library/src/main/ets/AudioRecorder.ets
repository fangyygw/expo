import { audio } from '@kit.AudioKit';
import { BusinessError, deviceInfo } from '@kit.BasicServicesKit';
import { media } from '@kit.MediaKit';
import { fileIo as fs, fileUri } from '@kit.CoreFileKit';
import { util } from '@kit.ArkTS';
import {
  AsyncFunction,
  Class,
  ExpoError,
  ExpoModuleContext,
  Function,
  Property,
  SharedObject,
} from '@expo-rnoh/expo-modules-core';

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

function isValidDevice(device: audio.AudioDeviceDescriptor | undefined): boolean {
  return !!device && device.deviceType !== audio.DeviceType.INVALID && device.id > 0;
}

function inputs(): audio.AudioDeviceDescriptors {
  const result: audio.AudioDeviceDescriptors = [];
  const seen: Set<number> = new Set();
  try {
    const mediaInputs = audio
      .getAudioManager()
      .getSessionManager()
      .getAvailableDevices(audio.DeviceUsage.MEDIA_INPUT_DEVICES);
    for (let i = 0; i < mediaInputs.length; i++) {
      const item = mediaInputs[i];
      if (isValidDevice(item) && !seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      }
    }
  } catch (error) {
    console.warn('getAvailableDevices fallback: ' + (error as Error).message);
  }
  try {
    const routingInputs = audio
      .getAudioManager()
      .getRoutingManager()
      .getDevicesSync(audio.DeviceFlag.INPUT_DEVICES_FLAG);
    for (let i = 0; i < routingInputs.length; i++) {
      const item = routingInputs[i];
      if (isValidDevice(item) && !seen.has(item.id)) {
        seen.add(item.id);
        result.push(item);
      }
    }
  } catch (error) {
    console.warn('getDevicesSync fallback: ' + (error as Error).message);
  }
  return result;
}

interface Options {
  directory?: string;
  numberOfChannels?: number;
  bitRate?: number;
  sampleRate?: number;
}

export class ExpoAudioRecorder extends SharedObject {
  public readonly recorder: media.AVRecorder;
  public readonly file: fs.File;
  public readonly uri: string;
  private released: boolean = false;

  constructor(recorder: media.AVRecorder, file: fs.File, path: string) {
    super();
    this.__expo_module_name__ = 'ExpoAudio';
    this.__expo_class_name__ = 'AudioRecorder';
    this.recorder = recorder;
    this.file = file;
    this.uri = fileUri.getUriFromPath(path);
  }

  public getAvailableInputs(): RecorderInput[] {
    return inputs().map((input: audio.AudioDeviceDescriptor) => new RecorderInput(input));
  }

  public async getCurrentInput(): Promise<RecorderInput> {
    const available = inputs();
    let input: audio.AudioDeviceDescriptor | undefined = undefined;
    try {
      const selected = audio.getAudioManager().getSessionManager().getSelectedMediaInputDevice();
      if (isValidDevice(selected)) {
        input =
          available.find((device: audio.AudioDeviceDescriptor) => device.id === selected.id) ??
          selected;
      }
    } catch (error) {
      console.warn('getSelectedMediaInputDevice fallback: ' + (error as Error).message);
    }
    if (!input && (this.recorder.state === 'started' || this.recorder.state === 'paused')) {
      try {
        const info = await this.recorder.getCurrentAudioCapturerInfo();
        const candidate = info.deviceDescriptors[0];
        if (isValidDevice(candidate)) {
          input = available.find(
            (device: audio.AudioDeviceDescriptor) => device.id === candidate.id
          );
        }
      } catch (error) {
        console.warn('getCurrentAudioCapturerInfo fallback: ' + (error as Error).message);
      }
    }
    if (!input) {
      input = available[0];
    }
    if (!input) throw new ExpoError('ERR_AUDIO_INPUT', 'No active audio input');
    return new RecorderInput(input);
  }

  public async setInput(targetUid: string): Promise<undefined> {
    if (deviceInfo.sdkApiVersion < 21 || !canIUse('SystemCapability.Multimedia.Audio.Device')) {
      throw new ExpoError(
        'ERR_UNAVAILABLE',
        'Audio input selection requires AudioSessionManager on API 21+'
      );
    }
    const available = inputs();
    const matched = available.find(
      (device: audio.AudioDeviceDescriptor) => String(device.id) === targetUid
    );
    if (!matched) {
      throw new ExpoError('ERR_AUDIO_INPUT', 'Unknown audio input ID');
    }
    const sessionManager = audio.getAudioManager().getSessionManager();
    let selectable: audio.AudioDeviceDescriptors = [];
    try {
      selectable = sessionManager.getAvailableDevices(audio.DeviceUsage.MEDIA_INPUT_DEVICES);
    } catch (error) {
      console.warn('getAvailableDevices failed: ' + (error as Error).message);
    }
    const selectableInput = selectable.find(
      (device: audio.AudioDeviceDescriptor) => String(device.id) === targetUid
    );
    if (selectableInput) {
      await sessionManager.selectMediaInputDevice(selectableInput);
      return undefined;
    }
    try {
      await sessionManager.selectMediaInputDevice(matched);
    } catch (error) {
      const err = error as BusinessError;
      if (selectable.length === 0 || err.code === 6800101) {
        await sessionManager.clearSelectedMediaInputDevice();
      } else {
        throw error as Error;
      }
    }
    return undefined;
  }

  public async command(cmd: string): Promise<null> {
    switch (cmd) {
      case 'start':
        await this.recorder.start();
        break;
      case 'pause':
        if (this.recorder.state === 'started') {
          await this.recorder.pause();
        }
        break;
      case 'resume':
        if (this.recorder.state === 'paused') {
          await this.recorder.resume();
        }
        break;
      case 'stop':
        if (this.recorder.state === 'started' || this.recorder.state === 'paused') {
          await this.recorder.stop();
        }
        break;
      default:
        throw new ExpoError('ERR_AUDIO_OPERATION', 'Unknown recorder command');
    }
    return null;
  }

  public override deallocate(): void {
    if (this.released) {
      return;
    }
    this.released = true;
    const fileRef = this.file;
    this.recorder
      .release()
      .finally(() => {
        try {
          fs.closeSync(fileRef);
        } catch (closeError) {
          console.warn((closeError as Error).message);
        }
      })
      .catch((err: Error) => console.warn(err.message));
  }
}

export function bindRecorder(context: ExpoModuleContext): void {
  Class('AudioRecorder', () => {
    Property('uri', (args: Object[]): string => (args[0] as ExpoAudioRecorder).uri);
    Function('getAvailableInputs', (args: Object[]): RecorderInput[] =>
      (args[0] as ExpoAudioRecorder).getAvailableInputs()
    );
    AsyncFunction('getCurrentInput', (args: Object[]): Promise<RecorderInput> =>
      (args[0] as ExpoAudioRecorder).getCurrentInput()
    );
    AsyncFunction('setInput', (args: Object[]): Promise<undefined> =>
      (args[0] as ExpoAudioRecorder).setInput(String(args[1]))
    );
    AsyncFunction('command', (args: Object[]): Promise<null> =>
      (args[0] as ExpoAudioRecorder).command(args[1] as string)
    );
  });
  AsyncFunction('prepareRecorder', async (args: Object[]): Promise<ExpoAudioRecorder> => {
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
    return new ExpoAudioRecorder(recorder, file, path);
  });
}
