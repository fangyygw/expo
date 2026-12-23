import * as Audio from 'expo-audio';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export const sample = require('../../assets/live-photo/video.mp4');

const WAV_FILE_NAME = 'expo-audio-sample-440hz.wav';
const WAV_SAMPLE_RATE = 16000;
const WAV_SAMPLES = WAV_SAMPLE_RATE;
const WAV_DATA_SIZE = WAV_SAMPLES * 2;
const WAV_TOTAL_SIZE = 44 + WAV_DATA_SIZE;

// Upstream iOS AudioTapProcessor attaches to tracks.firstObject, so audio
// sampling needs a pure-audio track at index 0 rather than a muxed MP4.
export function pureAudioWavSource(): { uri: string } {
  const file = new File(Paths.cache, WAV_FILE_NAME);
  if (!file.exists || file.size !== WAV_TOTAL_SIZE) {
    const buffer = new ArrayBuffer(WAV_TOTAL_SIZE);
    const view = new DataView(buffer);
    const writeAscii = (offset: number, text: string) => {
      for (let i = 0; i < text.length; i++) {
        view.setUint8(offset + i, text.charCodeAt(i));
      }
    };
    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + WAV_DATA_SIZE, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, WAV_SAMPLE_RATE, true);
    view.setUint32(28, WAV_SAMPLE_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeAscii(36, 'data');
    view.setUint32(40, WAV_DATA_SIZE, true);
    for (let i = 0; i < WAV_SAMPLES; i++) {
      const value = Math.round(Math.sin((2 * Math.PI * 440 * i) / WAV_SAMPLE_RATE) * 16000);
      view.setInt16(44 + i * 2, value, true);
    }
    file.create({ intermediates: true, overwrite: true });
    file.write(new Uint8Array(buffer));
  }
  return { uri: file.uri };
}

export async function localSample() {
  const entry = await Asset.fromModule(sample).downloadAsync();
  assertResult(entry.localUri, '内置音轨未下载');
  return entry.localUri;
}

export async function waitFor(check: () => boolean, description: string, timeout = 6000) {
  const deadline = Date.now() + timeout;
  while (!check()) {
    if (Date.now() >= deadline) throw new Error(description + '超时');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

export async function requireMicrophone() {
  let permission = await Audio.getRecordingPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) {
    permission = await Audio.requestRecordingPermissionsAsync();
  }
  if (!permission.granted) throw new CaseConditionError('请先授予麦克风权限。');
}

export async function withRecorder<T>(task: (recorder: InstanceType<typeof Audio.AudioModule.AudioRecorder>) => Promise<T>) {
  await requireMicrophone();
  const recorder = new Audio.AudioModule.AudioRecorder(Audio.RecordingPresets.HIGH_QUALITY);
  try {
    return await task(recorder);
  } finally {
    const uri = recorder.uri;
    try {
      if (recorder.getStatus().canRecord) await recorder.stop();
    } finally {
      recorder.release();
      if (uri?.startsWith('file:')) {
        const file = new File(uri);
        if (file.exists) file.delete();
      }
    }
  }
}
