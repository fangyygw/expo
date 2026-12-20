import { Directory, File, Paths } from 'expo-file-system';

import {
  check,
  FileApiCase,
  shortUri,
  withTempDirectory,
} from '../FileCaseLayout';

const expected =
  'File / Directory 元数据准确（含显式 MIME 与递归目录大小 null → 0 → 5 B），且 File#watch 能收到变化事件并在 remove 后停止。';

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
        withTempDirectory('F-17-001', log, async (root) => {
          const missingDir = new Directory(root, 'missing-dir');
          log(`缺失目录 size=${String(missingDir.size)}, exists=${missingDir.exists}`);
          check(missingDir.size === null, `缺失目录 size 应为 null，实际 ${String(missingDir.size)}`);

          const sizedDir = root.createDirectory('sized-dir');
          log(`空目录 size=${String(sizedDir.size)}, parent=${shortUri(sizedDir.parentDirectory.uri)}`);
          check(sizedDir.size === 0, `空目录 size 应为 0，实际 ${String(sizedDir.size)}`);
          check(sizedDir.name === 'sized-dir', `Directory.name 异常: ${sizedDir.name}`);

          const f1 = sizedDir.createFile('a.txt', 'text/plain');
          f1.write('abc');
          const nested = sizedDir.createDirectory('nested');
          const f2 = nested.createFile('b.custom', 'application/x-demo');
          f2.write('de');
          const finalDirSize = new Directory(sizedDir.uri).size;
          log(`嵌套文件写入后 Directory.size=${String(finalDirSize)}（期望 5）`);
          check(finalDirSize === 5, `递归目录 size 应为 5，实际 ${String(finalDirSize)}`);

          const ghostFile = new File(root, 'ghost.txt');
          log(`未创建文件 type=${JSON.stringify(ghostFile.type)}`);
          check(ghostFile.type === '', `未创建文件 type 应为空字符串，实际 ${ghostFile.type}`);

          log(
            `f2 属性: name=${f2.name}, ext=${f2.extension}, type=${f2.type}, size=${f2.size}, md5=${String(f2.md5)}`
          );
          log(
            `f2 时间/URI: creationTime=${String(f2.creationTime)}, lastModified=${String(f2.lastModified)}, modificationTime=${String(f2.modificationTime)}, contentUri=${shortUri(f2.contentUri)}`
          );
          check(f2.extension === '.custom', `extension 异常: ${f2.extension}`);
          check(f2.parentDirectory.name === 'nested', `parentDirectory 异常: ${f2.parentDirectory.name}`);
          check(f2.type === 'application/x-demo', `显式 mimeType 未保留: ${f2.type}`);
          check(f2.size === 2 && typeof f2.md5 === 'string' && f2.md5.length === 32, 'md5/size 异常');
          check(typeof f2.contentUri === 'string' && f2.contentUri.length > 0, 'contentUri 为空');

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

          return `Directory.size: null→0→5，元数据完整，File#watch 事件=${events.length} 次且已停止。`;
        })
      }
    />
  );
}
