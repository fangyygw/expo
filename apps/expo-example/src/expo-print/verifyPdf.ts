import { File, Paths } from 'expo-file-system';
import type { FilePrintOptions, FilePrintResult } from 'expo-print';
import { Platform } from 'react-native';

import { assertResult } from '../validation/publicTypes';

export async function verifyPdf(
  result: FilePrintResult,
  options: FilePrintOptions | undefined,
  dispose: (cleanup: () => void) => void
) {
  const cachePrefix = Paths.cache.uri.replace(/\/+$/, '') + '/';
  assertResult(
    typeof result?.uri === 'string' && result.uri.startsWith(cachePrefix),
    '没有返回应用缓存中的 PDF 文件。'
  );
  const file = new File(result.uri);
  dispose(() => {
    if (file.exists) file.delete();
  });
  const size = file.size;
  assertResult(size > 5, 'PDF 文件为空或内容不完整。');
  const handle = file.open();
  try {
    assertResult(String.fromCharCode(...handle.readBytes(5)) === '%PDF-', '文件缺少 PDF 文件头。');
  } finally {
    handle.close();
  }

  const numberOfPages = result.numberOfPages;
  if (numberOfPages !== undefined || String(Platform.OS) !== 'harmony') {
    assertResult(Number.isSafeInteger(numberOfPages) && numberOfPages > 0, '返回的 PDF 页数无效。');
  }
  if (options?.base64) {
    assertResult(
      result.base64 && result.base64.replace(/\s+/g, '') === (await file.base64()).replace(/\s+/g, ''),
      'Base64 与 PDF 文件内容不一致。'
    );
  }
  return {
    uri: result.uri,
    size,
    numberOfPages,
    base64Length: result.base64?.length,
  };
}
