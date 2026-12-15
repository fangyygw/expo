import { audio } from '@kit.AudioKit';
import { ExpoModule, ExpoModuleContext } from '@expo-rnoh/expo-modules-core';

interface StreamOptions {
  sampleRate: number;
  channels: number;
  encoding: string;
}

class BufferEvent {
  public bytes: number[];
  public timestamp: number;
  constructor(data: ArrayBuffer) {
    this.bytes = Array.from(new Uint8Array(data));
    this.timestamp = Date.now() / 1000;
  }
}

export function bindStream(module: ExpoModule, context: ExpoModuleContext): void {
  module.methods.set('startStream', async (args: Object[]) => {
    const options = args[0] as StreamOptions;
    const channel = 'expo:audioBuffer:' + String(args[1]);
    const capture = await audio.createAudioCapturer({
      streamInfo: {
        samplingRate: options.sampleRate,
        channels: options.channels as audio.AudioChannel,
        sampleFormat: options.encoding === 'int16' ?
          audio.AudioSampleFormat.SAMPLE_FORMAT_S16LE : audio.AudioSampleFormat.SAMPLE_FORMAT_F32LE,
        encodingType: audio.AudioEncodingType.ENCODING_TYPE_RAW
      },
      capturerInfo: {source: audio.SourceType.SOURCE_TYPE_MIC, capturerFlags: 0}
    });
    capture.on('readData', (data: ArrayBuffer) => context.emit(channel, new BufferEvent(data)));
    try {
      await capture.start();
    } catch (error) {
      await capture.release();
      throw error as Error;
    }
    return context.resources.retain('audioStream', capture, () => {
      capture.off('readData');
      capture.stop().finally(() => capture.release()).catch((error: Error) => console.warn(error.message));
    });
  });
}
