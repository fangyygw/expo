import { useEffect, useRef, useState } from 'react';
import { File, Paths } from 'expo-file-system';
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

function cleanupPickerCache(result: ImagePickerResult | undefined) {
  if (!result || result.canceled) return;
  const cachePrefix = Paths.cache.uri.replace(/\/+$/, '') + '/';
  for (const asset of result.assets) {
    if (!asset.uri?.startsWith(cachePrefix)) continue;
    try {
      const file = new File(asset.uri);
      if (file.exists) file.delete();
    } catch {
      // Ignore cleanup failures for cache files already evicted by OS.
    }
  }
}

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
  if (access !== undefined && !['all', 'limited', 'none'].includes(access)) {
    throw new Error('未知访问级别：' + String(access));
  }
  return `status=${value.status}，granted=${value.granted}，canAskAgain=${value.canAskAgain}，expires=${value.expires}${access ? '，accessPrivileges=' + access : ''}`;
}

export function describePickerResult(result: ImagePickerResult) {
  if (result.canceled) {
    if (result.assets !== null) throw new Error('取消时 assets 应为 null。');
    return '已取消 · canceled=true，assets=null';
  }
  if (
    !result.assets?.length ||
    result.assets.some((item) => {
      if (!item.uri) return true;
      if (item.type === 'video') {
        const validDuration = item.duration == null || item.duration >= 0;
        return !(item.width > 0 && item.height > 0 && validDuration);
      }
      return !(item.width > 0 && item.height > 0);
    })
  )
    throw new Error('资源 URI、宽高或视频时长无效。');
  const first = result.assets[0]!;
  const details = [`${first.width} × ${first.height}`];
  if (first.type) details.push(`type=${first.type}`);
  if (first.mimeType) details.push(`mime=${first.mimeType}`);
  if (first.duration != null) details.push(`${first.duration} ms`);
  if (first.fileSize) details.push(`${first.fileSize} 字节`);
  if (first.base64) details.push(`Base64 长度 ${first.base64.length}`);
  if (first.exif) details.push(`EXIF ${Object.keys(first.exif).length} 项`);
  return `返回资源数：${result.assets.length}（首项：${details.join('，')}）。请核对下方预览。`;
}

export function usePickerPreview() {
  const [result, setResult] = useState<ImagePickerResult>();
  const [observations, setObservations] = useState<Record<string, string | null>>({});
  const latest = useRef<ImagePickerResult | undefined>(undefined);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cleanupPickerCache(latest.current);
      latest.current = undefined;
    };
  }, []);

  function show(next?: ImagePickerResult) {
    if (!mounted.current) {
      cleanupPickerCache(next);
      return;
    }
    if (latest.current !== next) {
      cleanupPickerCache(latest.current);
    }
    latest.current = next;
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
      {asset.fileSize != null && <DataRow label="文件大小" value={`${asset.fileSize} 字节`} />}
      {asset.duration != null && <DataRow label="时长" value={`${asset.duration} ms`} />}
      {asset.base64 != null && (
        <DataRow label="Base64 长度" value={`${asset.base64.length}`} />
      )}
      {asset.exif != null && (
        <DataRow label="EXIF 字段数" value={`${Object.keys(asset.exif).length}`} />
      )}
      <DataRow label="URI" value={asset.uri} />
    </>
  );
}
