import { DownloadTask, File } from 'expo-file-system';

import {
  check,
  FileApiCase,
  formatBytes,
  TEST_ENDPOINTS,
  withTempDirectory,
  withTimeout,
} from '../FileCaseLayout';

const expected =
  'File.downloadFileAsync 与 DownloadTask（progress/state/savable/fromSavable/cancel/release）均按预期执行且字节数一致。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.downloadFileAsync 与 DownloadTask"
      actionLabel="执行现代下载校验"
      precondition="设备需可访问公网测试端点 https://httpbin.org，且应用具备网络权限（ohos.permission.INTERNET）。"
      steps={[
        '1. 点击「执行现代下载校验」，调用 File.downloadFileAsync 下载 2048 字节样本并校验大小。',
        '2. 使用 File.createDownloadTask 监听 progress 事件并完成下载，检查 state、savable() 与 release()。',
        '3. 构造 DownloadTask.fromSavable 与 new DownloadTask 后调用 cancel() / release() 验证任务取消与释放。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-18-001', log, async (root) => {
          const url = TEST_ENDPOINTS.bytes(2048);
          const directFile = new File(root, 'direct.bin');
          const downloaded = await withTimeout(
            File.downloadFileAsync(url, directFile, { idempotent: true }),
            20000,
            'downloadFileAsync'
          );
          log(`downloadFileAsync 完成：size=${formatBytes(downloaded.size)}`);
          check(downloaded.exists && downloaded.size === 2048, `下载大小异常: ${downloaded.size}`);

          const taskFile = new File(root, 'task.bin');
          let progressEvents = 0;
          const task = File.createDownloadTask(url, taskFile);
          const sub = task.addListener('progress', (event) => {
            progressEvents += 1;
            if (progressEvents === 1 || event.bytesWritten === event.totalBytes) {
              log(`progress(${progressEvents}): ${event.bytesWritten}/${event.totalBytes}`);
            }
          });
          try {
            const initialState = task.state;
            check(initialState === 'idle', `初始状态应为 idle，实际 ${initialState}`);
            let idleSavableThrew = false;
            try {
              task.savable();
            } catch {
              idleSavableThrew = true;
            }
            check(idleSavableThrew, 'idle 状态下 savable() 应当抛错');
            log(`idle 状态 savable() 正确抛错=${idleSavableThrew}`);

            const res = await withTimeout(task.downloadAsync(), 20000, 'DownloadTask.downloadAsync');
            check(res !== null && res.exists && res.size === 2048, `任务下载大小异常: ${res?.size}`);
            check(task.state === 'completed', `完成后状态应为 completed，实际 ${task.state}`);
            log(`task state: ${initialState} -> ${task.state}, size=${formatBytes(res.size)}`);
          } finally {
            sub.remove();
            task.release();
          }

          const paused = DownloadTask.fromSavable({
            url,
            fileUri: new File(root, 'restored.bin').uri,
            isDirectory: false,
            headers: { 'X-Verify': '1' },
            resumeData: 'checkpoint-v1',
          });
          let roundtrip: DownloadTask | undefined;
          try {
            check(paused.state === 'paused', `fromSavable 后状态应为 paused，实际 ${paused.state}`);
            const saved = paused.savable();
            check(
              saved.url === url &&
                saved.isDirectory === false &&
                saved.resumeData === 'checkpoint-v1' &&
                saved.headers?.['X-Verify'] === '1',
              'paused 状态下 savable() 返回字段不完整'
            );
            roundtrip = DownloadTask.fromSavable(saved);
            check(roundtrip.state === 'paused', `二次恢复后状态应为 paused，实际 ${roundtrip.state}`);
            log('paused 状态 savable() 与 DownloadTask.fromSavable 往返校验通过');
          } finally {
            paused.cancel();
            paused.release();
            roundtrip?.cancel();
            roundtrip?.release();
          }

          const cancelTask = new DownloadTask(TEST_ENDPOINTS.largeRange, new File(root, 'cancel.bin'));
          cancelTask.cancel();
          check(cancelTask.state === 'cancelled', `cancel 后状态应为 cancelled，实际 ${cancelTask.state}`);
          cancelTask.release();
          log(`new DownloadTask cancel/release 完成，state=${cancelTask.state}`);

          return `downloadFileAsync 与 DownloadTask 均下载 2048 B（progress=${progressEvents} 次）。`;
        })
      }
    />
  );
}
