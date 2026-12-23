import * as Audio from 'expo-audio';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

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

const MELODY_PHRASE_SEC = 2;
const MELODY_REPEATS = 6;
const MELODY_TOTAL_SAMPLES = WAV_SAMPLE_RATE * MELODY_PHRASE_SEC * MELODY_REPEATS;
const MELODY_DATA_SIZE = MELODY_TOTAL_SAMPLES * 2;
const MELODY_TOTAL_SIZE = 44 + MELODY_DATA_SIZE;

function writeMelodyWav(
  fileName: string,
  notesHz: number[],
  noteDurationSec: number
): { uri: string } {
  const file = new File(Paths.cache, fileName);
  if (!file.exists || file.size !== MELODY_TOTAL_SIZE) {
    const buffer = new ArrayBuffer(MELODY_TOTAL_SIZE);
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const writeAscii = (offset: number, text: string) => {
      for (let i = 0; i < text.length; i++) {
        view.setUint8(offset + i, text.charCodeAt(i));
      }
    };
    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + MELODY_DATA_SIZE, true);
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
    view.setUint32(40, MELODY_DATA_SIZE, true);

    const phraseSamples = WAV_SAMPLE_RATE * MELODY_PHRASE_SEC;
    const phraseBytes = phraseSamples * 2;
    const noteSamples = Math.max(1, Math.round(WAV_SAMPLE_RATE * noteDurationSec));
    const attackSamples = Math.min(400, Math.floor(noteSamples / 4));
    for (let i = 0; i < phraseSamples; i++) {
      const noteIndex = Math.floor(i / noteSamples) % notesHz.length;
      const offsetInNote = i % noteSamples;
      const progress = offsetInNote / noteSamples;
      const attack = offsetInNote < attackSamples ? offsetInNote / attackSamples : 1;
      const decay = Math.exp(-3.0 * progress);
      const freq = notesHz[noteIndex]!;
      const phase = (2 * Math.PI * freq * offsetInNote) / WAV_SAMPLE_RATE;
      const sampleValue = 0.8 * Math.sin(phase) + 0.2 * Math.sin(2 * phase);
      const pcm = Math.round(sampleValue * attack * decay * 14000);
      view.setInt16(44 + i * 2, pcm, true);
    }

    const firstPhrase = bytes.subarray(44, 44 + phraseBytes);
    for (let r = 1; r < MELODY_REPEATS; r++) {
      bytes.set(firstPhrase, 44 + r * phraseBytes);
    }

    file.create({ intermediates: true, overwrite: true });
    file.write(bytes);
  }
  return { uri: file.uri };
}

export function audibleSampleA(): { uri: string } {
  return writeMelodyWav('expo-audio-sample-a-v1.wav', [523.25, 659.25, 783.99, 1046.5], 0.5);
}

export function audibleSampleB(): { uri: string } {
  return writeMelodyWav(
    'expo-audio-sample-b-v1.wav',
    [880.0, 880.0, 659.25, 659.25, 523.25, 523.25, 440.0, 392.0],
    0.25
  );
}

export async function enableLockScreenPlaybackMode() {
  await Audio.setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    allowsRecording: false,
    interruptionMode: 'doNotMix',
  });
}

export async function restorePlaybackAudioMode() {
  await Audio.setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: false,
    interruptionMode: 'mixWithOthers',
  }).catch(() => {});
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
  await Audio.setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });
  const recorder = new Audio.AudioModule.AudioRecorder(Audio.RecordingPresets.HIGH_QUALITY);
  try {
    return await task(recorder);
  } finally {
    const uri = recorder.uri;
    try {
      const status = recorder.getStatus();
      if (Platform.OS === 'ios' && recorder.isRecording && !status.isRecording) {
        try {
          recorder.record();
        } catch {}
      }
      if (recorder.isRecording || status.isRecording || status.canRecord) {
        try {
          await recorder.stop();
        } catch {}
      }
    } finally {
      recorder.release();
      if (uri?.startsWith('file:')) {
        const file = new File(uri);
        if (file.exists) file.delete();
      }
      await restorePlaybackAudioMode();
    }
  }
}
