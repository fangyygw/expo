import { useState } from 'react';
import { Image } from 'expo-image';
import type {
  ImagePickerAsset,
  ImagePickerResult,
  MediaLibraryPermissionResponse,
  PermissionResponse,
} from 'expo-image-picker';
import { PermissionStatus } from 'expo-image-picker';

import type { CaseResultState } from '../registry';
import { DataRow } from '../ui';

export function describePermission(value: PermissionResponse | MediaLibraryPermissionResponse) {
  if (
    !Object.values(PermissionStatus).includes(value.status) ||
    value.granted !== (value.status === 'granted') ||
    typeof value.canAskAgain !== 'boolean' ||
    (value.expires !== 'never' && !Number.isFinite(Number(value.expires)))
  ) {
    throw new Error('权限字段不一致。');
  }
  const access = 'accessPrivileges' in value ? value.accessPrivileges : undefined;
  return `status=${value.status}，granted=${value.granted}，canAskAgain=${value.canAskAgain}，expires=${value.expires}${access ? '，accessPrivileges=' + access : ''}`;
}

export function describePickerResult(result: ImagePickerResult) {
  if (result.canceled) {
    if (result.assets !== null) throw new Error('取消时 assets 应为 null。');
    return '已取消 · canceled=true，assets=null';
  }
  if (
    !result.assets?.length ||
    result.assets.some((item) => !item.uri || !(item.width > 0 && item.height > 0))
  )
    throw new Error('资源 URI 或宽高无效。');
  return '返回资源数：' + result.assets.length + '。请核对下方预览。';
}

export function usePickerPreview() {
  const [result, setResult] = useState<ImagePickerResult>();
  const [observations, setObservations] = useState<Record<string, string | null>>({});
  function show(next?: ImagePickerResult) {
    setObservations({});
    setResult(next);
  }
  function observe(uri: string, error: string | null) {
    setObservations((previous) => ({ ...previous, [uri]: error }));
  }
  function previewState(state: CaseResultState): CaseResultState {
    if (state.phase !== 'success' || !result || result.canceled) return state;
    const previews = result.assets.filter((asset) => asset.type !== 'video');
    const failure = previews.map((asset) => observations[asset.uri]).find(Boolean);
    if (failure) return { phase: 'error', output: '图片预览失败：' + failure };
    if (previews.some((asset) => observations[asset.uri] !== null)) {
      return { phase: 'running', output: '等待已选择的图片加载。' };
    }
    return state;
  }
  return { result, show, observe, previewState };
}

export function AssetPreview({
  assets,
  onPreview,
}: {
  assets: ImagePickerAsset[];
  onPreview: (uri: string, error: string | null) => void;
}) {
  return (
    <>
      {assets.map((asset, index) => (
        <AssetItem asset={asset} key={`${asset.uri}:${index}`} onPreview={onPreview} />
      ))}
    </>
  );
}

function AssetItem({
  asset,
  onPreview,
}: {
  asset: ImagePickerAsset;
  onPreview: (uri: string, error: string | null) => void;
}) {
  return (
    <>
      {asset.type !== 'video' && (
        <Image
          source={{ uri: asset.uri }}
          contentFit="contain"
          style={{ height: 150 }}
          onLoad={() => onPreview(asset.uri, null)}
          onError={({ error }) => onPreview(asset.uri, error || '图片无法显示。')}
        />
      )}
      <DataRow label="文件名" value={asset.fileName ?? '未提供'} />
      <DataRow label="MIME" value={asset.mimeType ?? '未提供'} />
      <DataRow label="尺寸" value={`${asset.width} × ${asset.height}`} />
      <DataRow label="URI" value={asset.uri} />
    </>
  );
}
