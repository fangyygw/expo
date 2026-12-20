import { CameraView } from 'expo-camera';
import { File } from 'expo-file-system';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Platform } from 'react-native';

import { CaseConditionError } from '../registry';
import { removeCameraOutput, requirePreview, useCameraOutput } from './cameraCases';

export function useRecordingCase(camera: RefObject<CameraView | null>, ready: boolean) {
  const [uri, show] = useCameraOutput();
  const [recording, setRecording] = useState(false);
  const [canControl, setCanControl] = useState(false);
  const [toggles, setToggles] = useState(0);
  const current = useRef<CameraView | null>(null);
  const stopped = useRef(false);
  const toggleCount = useRef(0);
  const controlBusy = useRef(false);

  useEffect(
    () => () => {
      const view = current.current;
      current.current = null;
      view?.stopRecording();
    },
    []
  );

  async function record(mode: 'timed' | 'stop' | 'toggle') {
    if (!['android', 'ios', 'harmony'].includes(String(Platform.OS))) {
      throw new CaseConditionError('此用例使用原生录像，请在支持录像的真机上运行。');
    }
    if (current.current) throw new CaseConditionError('录制仍在进行。');
    const view = requirePreview(camera, ready);
    if (mode === 'toggle' && !view.getSupportedFeatures().toggleRecordingAsyncAvailable) {
      throw new CaseConditionError('设备未声明支持暂停和继续录制。');
    }
    current.current = view;
    setRecording(true);
    stopped.current = false;
    toggleCount.current = 0;
    setToggles(0);
    show(undefined);
    const delay = setTimeout(() => {
      if (current.current === view) setCanControl(true);
    }, 800);
    try {
      const result = await view.recordAsync({ maxDuration: mode === 'timed' ? 3 : 20 });
      if (current.current !== view) {
        removeCameraOutput(result?.uri);
        throw new CaseConditionError('录制页面已关闭。');
      }
      const fileSize = result?.uri ? new File(result.uri).size : 0;
      if (!result?.uri || !fileSize) {
        removeCameraOutput(result?.uri);
        throw new Error('录制未返回非空视频文件。');
      }
      show(result.uri);
      if (mode === 'stop' && !stopped.current)
        throw new CaseConditionError('录制已自动结束，请重试并手动停止。');
      if (mode === 'toggle' && toggleCount.current < 2) {
        throw new CaseConditionError('请在录制过程中分别暂停和继续至少一次。');
      }
      return `已生成可供预览的视频文件（${fileSize} 字节）：${result.uri}`;
    } finally {
      clearTimeout(delay);
      if (current.current === view) {
        current.current = null;
        setRecording(false);
        setCanControl(false);
      }
    }
  }

  function stop() {
    if (!canControl || !current.current || controlBusy.current) return;
    stopped.current = true;
    current.current.stopRecording();
  }

  async function toggle() {
    const view = current.current;
    if (!view || !canControl || controlBusy.current) return;
    controlBusy.current = true;
    try {
      await view.toggleRecordingAsync();
      if (current.current === view) {
        toggleCount.current++;
        setToggles(toggleCount.current);
      }
    } finally {
      controlBusy.current = false;
    }
  }

  return { uri, recording, canControl, toggles, record, stop, toggle };
}
