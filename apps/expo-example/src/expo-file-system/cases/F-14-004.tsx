import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '返回正确的大小和 MD5。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.info"
      actionLabel="File.info"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.info」，页面写入 abc 后调用 info({ md5: true })。',
        '2. 查看日志中 exists / size / md5 / modificationTime。',
        '3. 在 Result 中核对 MD5 等于 900150983cd24fb0d6963f7d28e17f72。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-14-004', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          const info = file.info({ md5: true });
          log(`info({ md5: true }) → exists=${info.exists}，size=${info.size}，md5=${info.md5}`);
          log(`modificationTime=${info.modificationTime}，creationTime=${info.creationTime}`);
          check(info.exists && info.size === 3 && info.md5 === '900150983cd24fb0d6963f7d28e17f72', '大小应为 3 且 MD5 正确');
          const missing = new API.File(root, 'missing.txt').info();
          log(`不存在文件 info() → ${JSON.stringify(missing)}`);
          check(missing.exists === false, '不存在的文件应返回 exists=false');
          return expected;
        })
      }
    />
  );
}
