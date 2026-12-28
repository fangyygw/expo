import { File, UploadTask, UploadType } from 'expo-file-system';

import {
  check,
  FileApiCase,
  TEST_ENDPOINTS,
  withTempDirectory,
  withTimeout,
} from '../FileCaseLayout';

const expected =
  'File#upload（BINARY_CONTENT / MULTIPART）、File#createUploadTask 与 new UploadTask（progress/state/cancel/release）均正常执行并返回 HTTP 200。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.upload 与 UploadTask"
      actionLabel="执行现代上传校验"
      precondition="设备需可访问公网测试端点 https://httpbin.org/post，且应用具备网络权限。"
      steps={[
        '1. 点击「执行现代上传校验」，创建临时文本文件并调用 File#upload（BINARY_CONTENT）。',
        '2. 使用 File#createUploadTask（MULTIPART）监听 progress 事件，调用 uploadAsync() 并校验响应状态码与字段。',
        '3. 构造 new UploadTask 后调用 cancel() 与 release() 验证取消与释放。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-09-002', log, async (root) => {
          const payload = 'expo-file-system-upload-sdk57';
          const file = root.createFile('upload.txt', 'text/plain');
          file.write(payload);

          const binaryRes = await withTimeout(
            file.upload(TEST_ENDPOINTS.post, {
              httpMethod: 'POST',
              uploadType: UploadType.BINARY_CONTENT,
              headers: { 'Content-Type': 'text/plain' },
            }),
            20000,
            'File.upload(BINARY_CONTENT)'
          );
          log(`BINARY_CONTENT status=${binaryRes.status}, bodyLen=${binaryRes.body.length}`);
          check(
            binaryRes.status >= 200 && binaryRes.status < 300,
            `BINARY_CONTENT 状态异常: ${binaryRes.status}`
          );

          let progressEvents = 0;
          const uploadTask = file.createUploadTask(TEST_ENDPOINTS.post, {
            httpMethod: 'POST',
            uploadType: UploadType.MULTIPART,
            fieldName: 'file',
            mimeType: 'text/plain',
            parameters: { sdk: '57' },
          });
          const sub = uploadTask.addListener('progress', (event) => {
            progressEvents += 1;
            if (progressEvents === 1 || event.bytesSent === event.totalBytes) {
              log(`progress(${progressEvents}): ${event.bytesSent}/${event.totalBytes}`);
            }
          });
          try {
            const initState = uploadTask.state;
            const multiRes = await withTimeout(
              uploadTask.uploadAsync(),
              20000,
              'UploadTask.uploadAsync(MULTIPART)'
            );
            log(
              `MULTIPART state: ${initState} -> ${uploadTask.state}, status=${multiRes.status}`
            );
            check(
              multiRes.status >= 200 && multiRes.status < 300,
              `MULTIPART 状态异常: ${multiRes.status}`
            );
          } finally {
            sub.remove();
            uploadTask.release();
          }

          const cancelTask = new UploadTask(file, TEST_ENDPOINTS.post, {
            httpMethod: 'POST',
            uploadType: UploadType.BINARY_CONTENT,
          });
          cancelTask.cancel();
          cancelTask.release();
          log(`new UploadTask cancel/release 完成，state=${cancelTask.state}`);

          return `BINARY(${binaryRes.status}) 与 MULTIPART 上传成功（progress=${progressEvents} 次）。`;
        })
      }
    />
  );
}
