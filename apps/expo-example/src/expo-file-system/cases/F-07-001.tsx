import { Paths } from 'expo-file-system';

import {
  check,
  FileApiCase,
  formatBytes,
  shortUri,
  withTempDirectory,
} from '../FileCaseLayout';

const expected =
  'Paths.document / cache / bundle 均为有效目录引用，磁盘容量为正数，Paths.info 正确区分文件、目录、缺失路径与沙箱外路径。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Paths 目录、容量与信息"
      actionLabel="校验 Paths 目录与容量"
      precondition="示例应用运行在 HarmonyOS / Android / iOS 真机或模拟器上，无需额外权限。"
      steps={[
        '1. 点击「校验 Paths 目录与容量」，读取 Paths.document、Paths.cache、Paths.bundle、totalDiskSpace 与 availableDiskSpace。',
        '2. 在临时目录中创建测试文件与子目录，调用 Paths.info 校验文件、目录、缺失路径及沙箱外路径的返回字段。',
        '3. 在「执行步骤日志」与 Result 中核对实测值与自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-07-001', log, (root) => {
          const doc = Paths.document;
          const cache = Paths.cache;
          const bundle = Paths.bundle;
          log(`document=${shortUri(doc.uri)} exists=${doc.exists}`);
          log(`cache=${shortUri(cache.uri)} exists=${cache.exists}`);
          log(`bundle=${shortUri(bundle.uri)} exists=${bundle.exists}`);
          check(doc.exists && cache.exists && bundle.exists, 'document/cache/bundle 目录应存在');

          const total = Paths.totalDiskSpace;
          const avail = Paths.availableDiskSpace;
          log(`totalDiskSpace=${formatBytes(total)}`);
          log(`availableDiskSpace=${formatBytes(avail)}`);
          check(Number.isFinite(total) && total > 0, `totalDiskSpace 异常: ${total}`);
          check(
            Number.isFinite(avail) && avail >= 0 && avail <= total,
            `availableDiskSpace 异常: ${avail}`
          );

          const file = root.createFile('sample.txt', 'text/plain');
          file.write('hello');
          const sub = root.createDirectory('nested');
          const missingUri = Paths.join(root.uri, 'does-not-exist.txt');

          const fileInfo = Paths.info(file.uri);
          const dirInfo = Paths.info(sub.uri);
          const missingInfo = Paths.info(missingUri);
          const externalInfo = Paths.info('file:///nonexistent-sandbox-outside-path/foo.txt');

          log(`Paths.info(file)=${JSON.stringify(fileInfo)}`);
          log(`Paths.info(dir)=${JSON.stringify(dirInfo)}`);
          log(`Paths.info(missing)=${JSON.stringify(missingInfo)}`);
          log(`Paths.info(external)=${JSON.stringify(externalInfo)}`);

          check(fileInfo.exists === true && fileInfo.isDirectory === false, 'fileInfo 错误');
          check(dirInfo.exists === true && dirInfo.isDirectory === true, 'dirInfo 错误');
          check(missingInfo.exists === false, 'missingInfo.exists 应为 false');
          check(externalInfo.exists === false, 'externalInfo.exists 应为 false');

          return `容量 ${formatBytes(avail)} / ${formatBytes(total)}，Paths.info 4 类路径断言通过。`;
        })
      }
    />
  );
}
