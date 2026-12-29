import type { DocumentPickerOptions, DocumentPickerResult } from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { assertResult } from '../validation/publicTypes';

export function verifyDocumentPickerResult(
  result: DocumentPickerResult,
  options: DocumentPickerOptions | undefined,
  dispose: (cleanup: () => void) => void
) {
  if (result?.canceled === true) {
    assertResult(result.assets === null, '取消时 assets 应为 null。');
    return '已取消 · canceled=true，assets=null';
  }

  assertResult(
    result?.canceled === false && Array.isArray(result.assets) && result.assets.length > 0,
    '选择成功时应返回非空的文件列表。'
  );

  const checkCache = options?.copyToCacheDirectory !== false && Platform.OS !== 'web';
  const copies = checkCache ? new Map<string, File>() : null;
  if (copies) {
    const normalizeUri = (uri: string) =>
      uri.replace(/^file:\/\/\/private\/var\//, 'file:///var/').replace(/\/+$/, '');
    const cachePrefix = normalizeUri(Paths.cache.uri) + '/';
    for (const asset of result.assets) {
      if (
        typeof asset?.uri !== 'string' ||
        !normalizeUri(asset.uri).startsWith(cachePrefix) ||
        copies.has(asset.uri)
      )
        continue;
      const copy = new File(asset.uri);
      copies.set(asset.uri, copy);
      dispose(() => {
        if (copy.exists) copy.delete();
      });
    }
  }

  assertResult(options?.multiple || result.assets.length === 1, '单选应只返回一个文件。');
  for (const asset of result.assets) {
    assertResult(
      typeof asset?.name === 'string' && asset.name.trim() &&
        typeof asset.uri === 'string' && asset.uri.length > 0 &&
        Number.isFinite(asset.lastModified) &&
        (asset.mimeType === undefined || typeof asset.mimeType === 'string') &&
        (asset.size === undefined || (Number.isFinite(asset.size) && asset.size >= 0)),
      '文件名、URI 或文件元数据无效。'
    );
    if (copies) {
      const copy = copies.get(asset.uri);
      assertResult(copy?.exists, '未找到应用缓存中的文件副本。');
      assertResult(asset.size === undefined || copy.size === asset.size, '缓存副本大小与返回值不符。');
    }
  }

  return `已选择 ${result.assets.length} 个文件${checkCache ? ' · 缓存副本可读取' : ''}`;
}
