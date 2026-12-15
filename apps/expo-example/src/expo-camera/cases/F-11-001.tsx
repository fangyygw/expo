import { CameraView, useCameraPermissions } from 'expo-camera';
import { File } from 'expo-file-system';
import { useIsFocused } from 'expo-router/react-navigation';
import { useEffect, useRef, useState } from 'react';
import { Image } from 'react-native';
import { CaseConditionError, CaseResult, useCaseResult } from '../../registry';
import { Panel, Note, ActionButton, DataRow } from '../../ui';

export default function CameraPicture() {
  const [permission, requestPermission] = useCameraPermissions();
  const [open, setOpen] = useState(false);
  const [scan, setScan] = useState(false);
  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState({ count: 0, type: '无' });
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const focused = useIsFocused();
  const camera = useRef<CameraView>(null);
  const saved = useRef<File | null>(null);
  const generation = useRef(0);
  const { state, run } = useCaseResult();
  const busy = state.phase === 'running';
  const visible = focused && open && permission?.granted;
  function cleanup() {
    const file = saved.current;
    saved.current = null;
    if (file?.exists) file.delete();
  }
  useEffect(() => {
    if (!focused) {
      setReady(false);
      setOpen(false);
      setOutput('');
    }
    return () => {
      generation.current++;
      cleanup();
    };
  }, [focused]);
  async function capture() {
    const current = generation.current;
    if (!camera.current || !ready) throw new CaseConditionError('请等待预览就绪');
    const ref = await camera.current.takePictureAsync({ pictureRef: true, quality: 0.85 });
    if (!ref) throw new Error('没有返回照片引用');
    try {
      if (!(ref.width > 0 && ref.height > 0)) throw new Error('照片描述无效');
      const result = await ref.savePictureAsync({ quality: 0.8, base64: true });
      const file = new File(result.uri);
      let retained = false;
      try {
        if (
          !file.exists ||
          !file.size ||
          result.width !== ref.width ||
          result.height !== ref.height ||
          !result.base64?.length
        )
          throw new Error('导出文件、像素或编码不符合预期');
        if (current !== generation.current) throw new CaseConditionError('页面已关闭');
        cleanup();
        saved.current = file;
        retained = true;
        setOutput(file.uri);
        return (
          result.width +
          ' × ' +
          result.height +
          '，文件 ' +
          file.size +
          ' 字节，Base64 长度 ' +
          result.base64.length
        );
      } finally {
        if (!retained && file.exists) file.delete();
      }
    } finally {
      ref.release();
    }
  }
  return (
    <>
      <Panel eyebrow="用例说明" title="照片引用与连续扫码">
        <Note>
          在允许拍摄的环境中对准测试图。打开预览，拍摄并导出，核对方向和宽高。开启扫码后先对准同一个码，再切换不同的码，观察类型与次数。关闭预览后计数应停止。
        </Note>
        <Note>仅显示扫码类型，不记录内容。照片写入示例缓存，替换、清理或离开页面时删除。</Note>
      </Panel>
      <Panel eyebrow="交互测试">
        {!permission?.granted ? (
          <ActionButton label="申请相机权限" onPress={() => void requestPermission()} />
        ) : (
          <ActionButton
            label={open ? '停止预览' : '打开预览'}
            disabled={busy}
            onPress={() => {
              setReady(false);
              setError('');
              setOpen(!open);
            }}
          />
        )}
        {visible && (
          <CameraView
            ref={camera}
            style={{ height: 300, width: '100%' }}
            facing="back"
            onCameraReady={() => setReady(true)}
            onMountError={(e) => {
              setReady(false);
              setError(e.message);
            }}
            onBarcodeScanned={
              scan ? (e) => setSeen((last) => ({ count: last.count + 1, type: e.type })) : undefined
            }
          />
        )}
        {!!error && <Note>{error}</Note>}
        <ActionButton
          label="拍摄并导出照片引用"
          disabled={!visible || !ready || busy}
          onPress={() => void run(capture)}
        />
        <ActionButton
          label={scan ? '关闭扫码' : '开启连续扫码'}
          disabled={!visible || !ready || busy}
          onPress={() => setScan(!scan)}
        />
        <DataRow label="识别次数与类型" value={seen.count + ' · ' + seen.type} />
      </Panel>
      <Panel eyebrow="Result">
        <CaseResult
          state={state}
          expected="导出像素尺寸一致，文件与 Base64 非空。扫码次数需目检。"
        />
        {!!output && (
          <>
            <Image
              source={{ uri: output }}
              resizeMode="contain"
              style={{ height: 260, width: '100%' }}
            />
            <ActionButton
              label="清理临时照片"
              disabled={busy}
              onPress={() => {
                cleanup();
                setOutput('');
              }}
            />
          </>
        )}
      </Panel>
    </>
  );
}
