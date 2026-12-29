import { useEffect, useRef, useState } from 'react';
import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import {
  ImageManipulator,
  SaveFormat,
  type ImageManipulatorContext,
  type ImageRef,
  type ImageResult,
  type SaveOptions,
} from 'expo-image-manipulator';

import type { CaseResultState } from '../registry';
import { DataRow } from '../ui';

export const sample = require('../../assets/image/sample.png');

export async function sampleUri() {
  const asset = await Asset.fromModule(sample).downloadAsync();
  if (!asset.localUri) throw new Error('未取得本地图像 URI。');
  return asset.localUri;
}

export async function withContext<T>(action: (context: ImageManipulatorContext) => Promise<T>) {
  const context = ImageManipulator.manipulate(await sampleUri());
  try {
    return await action(context);
  } finally {
    context.release();
  }
}

export async function withRendered<T>(
  context: ImageManipulatorContext,
  action: (image: ImageRef) => Promise<T>
) {
  const image = await context.renderAsync();
  try {
    return await action(image);
  } finally {
    image.release();
  }
}

function normalizeFileUri(uri: string): string {
  return uri.replace(/^file:\/\/\/private\/var\//, 'file:///var/').replace(/\/+$/, '');
}

function removeOutput(uri: string | undefined) {
  if (!uri?.startsWith('file:')) return;
  try {
    const cachePrefix = normalizeFileUri(Paths.cache.uri) + '/';
    if (!normalizeFileUri(uri).startsWith(cachePrefix)) return;
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('清理图片处理缓存失败', error);
  }
}

export function useImagePreview() {
  const [preview, setPreview] = useState<ImageResult>();
  const [observation, setObservation] = useState<{ uri: string; error?: string }>();
  const current = useRef<ImageResult | undefined>(undefined);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      removeOutput(current.current?.uri);
      current.current = undefined;
    };
  }, []);
  function show(next?: ImageResult) {
    if (!active.current) {
      removeOutput(next?.uri);
      return;
    }
    if (current.current?.uri !== next?.uri) removeOutput(current.current?.uri);
    current.current = next;
    setObservation(undefined);
    setPreview(next);
  }
  function observe(uri: string, error?: string) {
    if (current.current?.uri === uri) setObservation({ uri, error });
  }
  function previewState(state: CaseResultState): CaseResultState {
    if (state.phase !== 'success' || !preview) return state;
    if (observation?.uri !== preview.uri) return { phase: 'running', output: '等待结果图片加载。' };
    if (observation.error) return { phase: 'error', output: '预览失败：' + observation.error };
    return state;
  }
  return [preview, show, observe, previewState] as const;
}

export function verifyImage(
  result: ImageResult,
  [width, height]: [number, number],
  show: (result: ImageResult) => void,
  base64 = false
) {
  if (
    !result.uri ||
    result.width !== width ||
    result.height !== height ||
    (base64 && !result.base64?.startsWith('iVBOR'))
  ) {
    removeOutput(result.uri);
    throw new Error(
      `输出未满足契约。尺寸 ${result.width}×${result.height}，预期 ${width}×${height}。`
    );
  }
  show(result);
  return `${width} × ${height}${base64 ? ' · 返回 PNG Base64' : ''}。请核对下方预览。`;
}

export async function savePreview(
  image: ImageRef,
  dims: [number, number],
  show: (result: ImageResult) => void,
  options: SaveOptions = { format: SaveFormat.PNG }
) {
  const result = await image.saveAsync(options);
  return verifyImage(result, dims, show, options.base64);
}

export function AssetPreview({
  preview,
  onResult,
}: {
  preview?: ImageResult;
  onResult: (uri: string, error?: string) => void;
}) {
  if (!preview) return null;
  return (
    <>
      <Image
        key={preview.uri}
        source={{ uri: preview.uri }}
        contentFit="contain"
        style={{ height: 160 }}
        onLoad={() => onResult(preview.uri)}
        onError={({ error }) => onResult(preview.uri, error || '图片无法显示。')}
      />
      <DataRow label="尺寸" value={`${preview.width} × ${preview.height}`} />
      <DataRow label="缓存 URI" value={preview.uri} />
    </>
  );
}
