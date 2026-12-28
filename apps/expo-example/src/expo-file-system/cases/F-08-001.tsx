import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import {
  check,
  FileApiCase,
  shortUri,
  withTempDirectory,
} from '../FileCaseLayout';

const expected =
  'File / Directory 元数据准确（递归目录大小与扩展名/MIME/摘要符合平台契约），且 File#watch 能收到变化事件并在 remove 后停止。';

function waitMs(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export default function TestCase() {
  return (
    <FileApiCase
      title="元数据、递归大小与 File.watch"
      actionLabel="校验元数据与 File.watch"
      precondition="示例应用可读写沙箱缓存目录（Paths.cache），无需额外权限。"
      steps={[
        '1. 点击「校验元数据与 File.watch」，依次核对缺失/空/含嵌套文件目录的 Directory.size。',
        '2. 核对 File 的 extension、parentDirectory、type（未创建时为空、createFile 显式 MIME）、creationTime、lastModified、modificationTime、contentUri、md5。',
        '3. 订阅 File#watch 后写入内容，校验触发事件；remove 后再次写入确认不再触发。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-08-001', log, async (root) => {
          const os = String(Platform.OS);
          const missingDir = new Directory(root, 'missing-dir');
          log(`缺失目录 size=${String(missingDir.size)}, exists=${missingDir.exists}`);
          if (os === 'android') {
            check(missingDir.size === 0, `Android 缺失目录 size 应为 0，实际 ${String(missingDir.size)}`);
          } else {
            check(missingDir.size === null, `缺失目录 size 应为 null，实际 ${String(missingDir.size)}`);
          }

          const sizedDir = root.createDirectory('sized-dir');
          log(`空目录 size=${String(sizedDir.size)}, parent=${shortUri(sizedDir.parentDirectory.uri)}`);
          check(sizedDir.size === 0, `空目录 size 应为 0，实际 ${String(sizedDir.size)}`);
          check(sizedDir.name === 'sized-dir', `Directory.name 异常: ${sizedDir.name}`);

          const f1 = sizedDir.createFile('a.txt', 'text/plain');
          f1.write('abc');
          const flatDirSize = new Directory(sizedDir.uri).size;
          log(`单层文件写入后 Directory.size=${String(flatDirSize)}（期望 3）`);
          check(flatDirSize === 3, `单层目录 size 应为 3，实际 ${String(flatDirSize)}`);
          const nested = sizedDir.createDirectory('nested');
          const f2 = nested.createFile('b.custom', 'application/x-demo');
          f2.write('de');
          const finalDirSize = new Directory(sizedDir.uri).size;
          if (os === 'ios') {
            log(`嵌套文件写入后 Directory.size=${String(finalDirSize)}（iOS 含 APFS 子目录项大小，期望 >= 5）`);
            check(
              typeof finalDirSize === 'number' && finalDirSize >= 5 && finalDirSize > (flatDirSize ?? 0),
              `iOS 递归目录 size 应 >= 5，实际 ${String(finalDirSize)}`
            );
          } else {
            log(`嵌套文件写入后 Directory.size=${String(finalDirSize)}（期望 5）`);
            check(finalDirSize === 5, `递归目录 size 应为 5，实际 ${String(finalDirSize)}`);
          }

          const ghostFile = new File(root, 'ghost.txt');
          log(`未创建文件 type=${JSON.stringify(ghostFile.type)}`);
          if (os === 'harmony') {
            check(ghostFile.type === '', `未创建文件 type 应为空字符串，实际 ${String(ghostFile.type)}`);
          } else {
            check(
              ghostFile.type === 'text/plain',
              `Android/iOS 未创建 .txt 文件应按扩展名推断 text/plain，实际 ${String(ghostFile.type)}`
            );
            const ghostNoExt = new File(root, 'ghost');
            check(
              ghostNoExt.type === null || ghostNoExt.type === undefined,
              `Android/iOS 无扩展名文件 type 应为 null，实际 ${String(ghostNoExt.type)}`
            );
          }

          log(
            `f1.type=${JSON.stringify(f1.type)}, f2 属性: name=${f2.name}, ext=${f2.extension}, type=${JSON.stringify(f2.type)}, size=${f2.size}, md5=${String(f2.md5)}`
          );
          log(
            `f2 时间/URI: creationTime=${String(f2.creationTime)}, lastModified=${String(f2.lastModified)}, modificationTime=${String(f2.modificationTime)}, contentUri=${f2.contentUri ? shortUri(f2.contentUri) : 'N/A (iOS)'}`
          );
          check(f1.type === 'text/plain', `f1.type 应为 text/plain，实际 ${String(f1.type)}`);
          check(f2.extension === '.custom', `extension 异常: ${f2.extension}`);
          check(f2.parentDirectory.name === 'nested', `parentDirectory 异常: ${f2.parentDirectory.name}`);
          if (os === 'harmony') {
            check(f2.type === 'application/x-demo', `显式 mimeType 未保留: ${String(f2.type)}`);
          } else {
            check(
              f2.type === null || f2.type === '',
              `Android/iOS .custom 扩展名无内置 MIME，期望 null 或空字符串，实际 ${String(f2.type)}`
            );
          }
          check(f2.size === 2 && typeof f2.md5 === 'string' && f2.md5.length === 32, 'md5/size 异常');
          if (os === 'android') {
            check(
              typeof f2.contentUri === 'string' && f2.contentUri.startsWith('content://'),
              `Android contentUri 应为 content://，实际 ${String(f2.contentUri)}`
            );
          } else if (os === 'harmony') {
            check(typeof f2.contentUri === 'string' && f2.contentUri.length > 0, 'contentUri 为空');
          } else {
            check(f2.contentUri === undefined, `iOS contentUri 应为 undefined，实际 ${String(f2.contentUri)}`);
          }

          const events: string[] = [];
          const sub = f1.watch(
            (event) => {
              events.push(event.type);
            },
            { debounce: 0 }
          );
          try {
            await waitMs(120);
            f1.write('updated-1');
            for (let i = 0; i < 15 && events.length === 0; i += 1) {
              await waitMs(100);
            }
            const firstCount = events.length;
            log(`File#watch 第一次写入触发事件数=${firstCount} (${events.join(',') || '无'})`);
            check(firstCount > 0, 'File#watch 未收到文件写入事件');
            sub.remove();
            await waitMs(120);
            f1.write('updated-2');
            await waitMs(350);
            log(`remove() 后第二次写入事件数=${events.length}`);
            check(events.length === firstCount, `remove() 后仍收到事件: ${events.length}`);
          } finally {
            sub.remove();
          }

          return `Directory.size: ${String(missingDir.size)}→0→3→${String(finalDirSize)}，元数据完整，File#watch 事件=${events.length} 次且已停止。`;
        })
      }
    />
  );
}
