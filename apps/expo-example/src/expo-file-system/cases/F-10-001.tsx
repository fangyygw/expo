import * as Legacy from 'expo-file-system/legacy';

import {
  check,
  FileApiCase,
  formatBytes,
  requireNativeFileSystem,
  shortUri,
} from '../FileCaseLayout';

const expected =
  'Legacy 目录常量、磁盘容量、writeAsStringAsync（UTF8/Base64/append）、readAsStringAsync、getInfoAsync(md5)、makeDirectoryAsync、readDirectoryAsync、copyAsync、moveAsync 与 deleteAsync 全部通过。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Legacy 本地文件与目录操作"
      actionLabel="校验 Legacy 本地 API"
      precondition="示例应用可读写沙箱缓存目录（cacheDirectory），无需额外权限。"
      steps={[
        '1. 点击「校验 Legacy 本地 API」，读取 documentDirectory / cacheDirectory / bundleDirectory 及磁盘容量。',
        '2. 执行 makeDirectoryAsync、writeAsStringAsync（UTF8、append:true、Base64）、readAsStringAsync、getInfoAsync(md5)、readDirectoryAsync、copyAsync、moveAsync、deleteAsync。',
        '3. 在「执行步骤日志」与 Result 核对每步结果与最终清理状态。',
      ]}
      expected={expected}
      verify={async (log) => {
        requireNativeFileSystem();
        log(`documentDirectory=${shortUri(String(Legacy.documentDirectory))}`);
        log(`cacheDirectory=${shortUri(String(Legacy.cacheDirectory))}`);
        log(`bundleDirectory=${shortUri(String(Legacy.bundleDirectory))}`);
        check(
          Boolean(Legacy.documentDirectory && Legacy.cacheDirectory),
          'documentDirectory / cacheDirectory 应非空'
        );

        const free = await Legacy.getFreeDiskStorageAsync();
        const total = await Legacy.getTotalDiskCapacityAsync();
        log(`disk: free=${formatBytes(free)}, total=${formatBytes(total)}`);
        check(total > 0 && free >= 0 && free <= total, 'Legacy 磁盘容量异常');

        const baseDir = `${Legacy.cacheDirectory}expo-example-legacy-${Date.now()}/`;
        await Legacy.makeDirectoryAsync(baseDir, { intermediates: true });
        try {
          const txt = `${baseDir}hello.txt`;
          await Legacy.writeAsStringAsync(txt, 'hello', { encoding: Legacy.EncodingType.UTF8 });
          await Legacy.writeAsStringAsync(txt, '-world', {
            encoding: Legacy.EncodingType.UTF8,
            append: true,
          });
          const readText = await Legacy.readAsStringAsync(txt, {
            encoding: Legacy.EncodingType.UTF8,
          });
          log(`write(append:true) + read => '${readText}'`);
          check(readText === 'hello-world', `append 失败，实际读回: ${readText}`);

          const b64Path = `${baseDir}b64.bin`;
          await Legacy.writeAsStringAsync(b64Path, 'YWJj', {
            encoding: Legacy.EncodingType.Base64,
          });
          const b64Back = await Legacy.readAsStringAsync(b64Path, {
            encoding: Legacy.EncodingType.UTF8,
          });
          log(`Base64 write/read => '${b64Back}'`);
          check(b64Back === 'abc', `Base64 往返异常: ${b64Back}`);

          const info = await Legacy.getInfoAsync(txt, { md5: true });
          log(`getInfoAsync(md5)=${JSON.stringify(info)}`);
          check(info.exists && info.size === 11 && Boolean(info.md5), 'getInfoAsync 异常');

          const copied = `${baseDir}copied.txt`;
          await Legacy.copyAsync({ from: txt, to: copied });
          const moved = `${baseDir}moved.txt`;
          await Legacy.moveAsync({ from: copied, to: moved });
          const movedText = await Legacy.readAsStringAsync(moved);
          const entries = await Legacy.readDirectoryAsync(baseDir);
          log(`readDirectoryAsync(${entries.length})=[${entries.join(', ')}]`);
          check(movedText === 'hello-world', 'copy/move 后内容不一致');
          check(
            entries.includes('moved.txt') && !entries.includes('copied.txt'),
            'moveAsync 后源/目标状态异常'
          );

          await Legacy.deleteAsync(moved);
          const afterDel = await Legacy.getInfoAsync(moved);
          check(!afterDel.exists, 'deleteAsync 后文件仍存在');
          return `Legacy CRUD、append、Base64 与 MD5(${String(info.md5).slice(0, 8)}...) 均通过。`;
        } finally {
          await Legacy.deleteAsync(baseDir, { idempotent: true });
          log('已清理 Legacy 临时目录');
        }
      }}
    />
  );
}
