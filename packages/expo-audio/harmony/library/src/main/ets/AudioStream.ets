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
  constructor(data: ArrayBuffer, startedAt: number) {
    this.bytes = Array.from(new Uint8Array(data));
    this.timestamp = Math.max(0, (Date.now() - startedAt) / 1000);
  }
}

function convertS16ToF32(data: ArrayBuffer): ArrayBuffer {
  const samples = new Int16Array(data);
  const output = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    output[i] = samples[i] / 32768.0;
  }
  return output.buffer;
}

async function createCapturer(
  sampleRate: number,
  channels: number,
  sampleFormat: audio.AudioSampleFormat
): Promise<audio.AudioCapturer> {
  const streamInfo: audio.AudioStreamInfo = {
    samplingRate: sampleRate,
    channels: channels as audio.AudioChannel,
    sampleFormat: sampleFormat,
    encodingType: audio.AudioEncodingType.ENCODING_TYPE_RAW
  };
  const capturerInfo: audio.AudioCapturerInfo = {
    source: audio.SourceType.SOURCE_TYPE_MIC,
    capturerFlags: 0
  };
  const capturerOptions: audio.AudioCapturerOptions = {
    streamInfo: streamInfo,
    capturerInfo: capturerInfo
  };
  return await audio.createAudioCapturer(capturerOptions);
}

export function bindStream(module: ExpoModule, context: ExpoModuleContext): void {
  module.methods.set('startStream', async (args: Object[]) => {
    const options = args[0] as StreamOptions;
    const channel = 'expo:audioBuffer:' + String(args[1]);
    const wantsFloat32 = options.encoding !== 'int16';
    let convertFromS16 = false;
    let capture: audio.AudioCapturer;
    if (wantsFloat32) {
      try {
        capture = await createCapturer(
          options.sampleRate,
          options.channels,
          audio.AudioSampleFormat.SAMPLE_FORMAT_F32LE
        );
      } catch (error) {
        // SAMPLE_FORMAT_F32LE is only supported on some HarmonyOS devices; fall back to S16LE and convert.
        console.warn('AudioCapturer F32LE unavailable, falling back to S16LE: ' + (error as Error).message);
        convertFromS16 = true;
        capture = await createCapturer(
          options.sampleRate,
          options.channels,
          audio.AudioSampleFormat.SAMPLE_FORMAT_S16LE
        );
      }
    } else {
      capture = await createCapturer(
        options.sampleRate,
        options.channels,
        audio.AudioSampleFormat.SAMPLE_FORMAT_S16LE
      );
    }
    const startedAt = Date.now();
    capture.on('readData', (data: ArrayBuffer) => {
      const payload = convertFromS16 ? convertS16ToF32(data) : data;
      context.emit(channel, new BufferEvent(payload, startedAt));
    });
    try {
      await capture.start();
    } catch (error) {
      capture.off('readData');
      try {
        await capture.release();
      } catch (releaseError) {
        console.warn((releaseError as Error).message);
      }
      throw error as Error;
    }
    return context.resources.retain('audioStream', capture, () => {
      capture.off('readData');
      const finish = (): Promise<void> => capture.release();
      if (capture.state === audio.AudioState.STATE_RUNNING) {
        capture.stop().finally(finish).catch((error: Error) => console.warn(error.message));
      } else {
        finish().catch((error: Error) => console.warn(error.message));
      }
    });
  });
}
