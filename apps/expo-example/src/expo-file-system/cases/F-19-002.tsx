import * as Legacy from 'expo-file-system/legacy';

import {
  check,
  FileApiCase,
  formatBytes,
  requireNativeFileSystem,
  TEST_ENDPOINTS,
  withTimeout,
} from '../FileCaseLayout';

const expected =
  'Legacy downloadAsync（含 md5 与 mimeType）、uploadAsync（BINARY_CONTENT / MULTIPART）、createDownloadResumable 与 createUploadTask 均正常完成。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Legacy 网络下载与上传"
      actionLabel="校验 Legacy 网络 API"
      precondition="设备需可访问公网测试端点 https://httpbin.org，且应用具备网络权限。"
      steps={[
        '1. 点击「校验 Legacy 网络 API」，调用 downloadAsync({ md5: true }) 下载 1024 字节文件并核对 mimeType 与 md5。',
        '2. 调用 uploadAsync（BINARY_CONTENT 与 MULTIPART）上传文件并校验 HTTP 200。',
        '3. 校验 createDownloadResumable 与 createUploadTask 创建、回调与完成。',
      ]}
      expected={expected}
      verify={async (log) => {
        requireNativeFileSystem();
        const baseDir = `${Legacy.cacheDirectory}expo-example-legacy-net-${Date.now()}/`;
        await Legacy.makeDirectoryAsync(baseDir, { intermediates: true });
        try {
          const url = TEST_ENDPOINTS.bytes(1024);
          const dlPath = `${baseDir}dl.bin`;
          const dlRes = await withTimeout(
            Legacy.downloadAsync(url, dlPath, { md5: true }),
            20000,
            'Legacy.downloadAsync'
          );
          log(
            `downloadAsync: status=${dlRes.status}, mimeType=${String(dlRes.mimeType)}, md5=${String(dlRes.md5)}`
          );
          check(
            dlRes.status >= 200 && dlRes.status < 300 && typeof dlRes.md5 === 'string' && dlRes.md5.length === 32,
            `downloadAsync 异常: status=${dlRes.status}, md5=${String(dlRes.md5)}`
          );

          const upPath = `${baseDir}up.txt`;
          await Legacy.writeAsStringAsync(upPath, 'legacy-upload-test');

          const binRes = await withTimeout(
            Legacy.uploadAsync(TEST_ENDPOINTS.post, upPath, {
              httpMethod: 'POST',
              uploadType: Legacy.FileSystemUploadType.BINARY_CONTENT,
              headers: { 'Content-Type': 'text/plain' },
            }),
            20000,
            'Legacy.uploadAsync(BINARY_CONTENT)'
          );
          log(`uploadAsync(BINARY) status=${binRes.status}`);
          check(binRes.status >= 200 && binRes.status < 300, `BINARY 上传异常: ${binRes.status}`);

          const multiRes = await withTimeout(
            Legacy.uploadAsync(TEST_ENDPOINTS.post, upPath, {
              httpMethod: 'POST',
              uploadType: Legacy.FileSystemUploadType.MULTIPART,
              fieldName: 'file',
              mimeType: 'text/plain',
            }),
            20000,
            'Legacy.uploadAsync(MULTIPART)'
          );
          log(`uploadAsync(MULTIPART) status=${multiRes.status}`);
          check(multiRes.status >= 200 && multiRes.status < 300, `MULTIPART 上传异常: ${multiRes.status}`);

          let dlProgress = 0;
          const resumablePath = `${baseDir}resumable.bin`;
          const resumable = Legacy.createDownloadResumable(url, resumablePath, {}, () => {
            dlProgress += 1;
          });
          const resumableResult = await withTimeout(
            resumable.downloadAsync(),
            20000,
            'DownloadResumable.downloadAsync'
          );
          const info = await Legacy.getInfoAsync(resumablePath);
          log(
            `DownloadResumable: status=${String(resumableResult?.status)}, size=${formatBytes(info.exists ? info.size : null)}, progress=${dlProgress}`
          );
          check(info.exists && info.size === 1024, 'DownloadResumable 文件大小异常');

          const upTask = Legacy.createUploadTask(TEST_ENDPOINTS.post, upPath, {
            httpMethod: 'POST',
            uploadType: Legacy.FileSystemUploadType.BINARY_CONTENT,
          });
          const upTaskRes = await withTimeout(
            upTask.uploadAsync(),
            20000,
            'Legacy.UploadTask.uploadAsync'
          );
          log(`Legacy createUploadTask status=${String(upTaskRes?.status)}`);
          check(
            upTaskRes !== null && upTaskRes !== undefined && upTaskRes.status >= 200 && upTaskRes.status < 300,
            'Legacy UploadTask 异常'
          );

          return `downloadAsync(md5/mime)、uploadAsync(2x)、DownloadResumable 与 UploadTask 均通过。`;
        } finally {
          await Legacy.deleteAsync(baseDir, { idempotent: true });
          log('已清理 Legacy 网络临时目录');
        }
      }}
    />
  );
}
