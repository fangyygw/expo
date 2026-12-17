import * as Audio from 'expo-audio';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import { CaseConditionError } from '../registry';
import { assertResult } from '../validation/publicTypes';

export const sample = require('../../assets/live-photo/video.mp4');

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
