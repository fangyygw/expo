import {
  CameraView,
  PermissionStatus,
  type CameraCapturedPicture,
  type CameraViewProps,
} from 'expo-camera';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router/react-navigation';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { StyleSheet } from 'react-native';

import { CaseConditionError } from '../registry';
import { ActionButton, DataRow } from '../ui';

type Permission = Awaited<
  ReturnType<typeof import('expo-camera').Camera.getCameraPermissionsAsync>
>;

export function formatPermission(permission: Permission) {
  const { status, granted, canAskAgain, expires } = permission;
  if (
    !Object.values(PermissionStatus).includes(status) ||
    granted !== (status === PermissionStatus.GRANTED) ||
    typeof canAskAgain !== 'boolean' ||
    (expires !== 'never' && !Number.isFinite(Number(expires)))
  ) {
    throw new Error('权限字段不符合公开接口约定。');
  }
  return `status=${status}，granted=${granted}，canAskAgain=${canAskAgain}，expires=${expires}`;
}

export function TestCamera({
  camera,
  permission,
  request,
  visible,
  setVisible,
  ready,
  setReady,
  busy,
  options,
}: {
  camera: RefObject<CameraView | null>;
  permission: Permission | null;
  request: () => Promise<Permission>;
  visible: boolean;
  setVisible: (value: boolean) => void;
  ready: boolean;
  setReady: (value: boolean) => void;
  busy?: boolean;
  options?: CameraViewProps;
}) {
  const focused = useIsFocused();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!focused) {
      setReady(false);
      setVisible(false);
    }
  }, [focused, setReady, setVisible]);
  return (
    <>
      <DataRow label="相机权限" value={permission?.status ?? '查询中'} />
      {!permission?.granted ? (
        <ActionButton
          label="申请相机权限"
          disabled={busy}
          onPress={() => {
            void request().catch((cause: unknown) =>
              setError(cause instanceof Error ? cause.message : String(cause))
            );
          }}
        />
      ) : (
        <ActionButton
          label={visible ? '关闭预览' : '打开预览'}
          disabled={busy}
          onPress={() => {
            setReady(false);
            setError('');
            setVisible(!visible);
          }}
        />
      )}
      {focused && visible && permission?.granted && (
        <CameraView
          facing="back"
          {...options}
          ref={camera}
          style={styles.preview}
          onCameraReady={() => setReady(true)}
          onMountError={({ message }) => {
            setReady(false);
            setError(message);
          }}
        />
      )}
      {error ? (
        <DataRow label="预览错误" value={error} />
      ) : (
        <DataRow label="预览" value={ready ? '已就绪' : '未就绪'} />
      )}
    </>
  );
}

export function requirePreview(camera: RefObject<CameraView | null>, ready: boolean) {
  if (!camera.current || !ready) throw new CaseConditionError('请打开预览并等待相机就绪。');
  return camera.current;
}

export function removeCameraOutput(uri: string | undefined) {
  if (!uri?.startsWith('file:')) return;
  try {
    if (!uri.startsWith(Paths.cache.uri.replace(/\/+$/, '') + '/')) return;
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('清理相机用例的缓存文件失败', error);
  }
}

export function useCameraOutput() {
  const [uri, setUri] = useState<string>();
  const latest = useRef<string | undefined>(undefined);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      removeCameraOutput(latest.current);
      latest.current = undefined;
    };
  }, []);
  function show(next?: string) {
    if (!active.current) {
      removeCameraOutput(next);
      return;
    }
    if (latest.current !== next) removeCameraOutput(latest.current);
    latest.current = next;
    setUri(next);
  }
  return [uri, show] as const;
}

export function inspectImage<
  T extends { uri?: string; url?: string; width: number; height: number }
>(photo: T | undefined): T & { uri: string } {
  const resolvedUri = photo?.uri || photo?.url;
  if (!photo || !resolvedUri || !(photo.width > 0 && photo.height > 0)) {
    removeCameraOutput(resolvedUri);
    throw new Error('未获得有效图片 URI 和尺寸。');
  }
  if (resolvedUri.startsWith('file:') && new File(resolvedUri).size <= 0) {
    removeCameraOutput(resolvedUri);
    throw new Error('照片文件为空。');
  }
  return { ...photo, uri: resolvedUri };
}

export function RecordedVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} style={styles.preview} nativeControls />;
}

export function PhotoPreview({
  uri,
  onLoad,
  onError,
}: {
  uri: string;
  onLoad: () => void;
  onError: (error: string) => void;
}) {
  return (
    <Image
      key={uri}
      source={{ uri }}
      contentFit="contain"
      style={styles.preview}
      onLoad={onLoad}
      onError={({ error }) => onError(error || '照片无法加载。')}
    />
  );
}

const styles = StyleSheet.create({
  preview: { height: 220, width: '100%' },
});
