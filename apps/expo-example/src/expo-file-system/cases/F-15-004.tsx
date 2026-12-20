import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '同步 Base64 内容等于 YWJj。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.base64Sync"
      actionLabel="File.base64Sync"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.base64Sync」，页面写入内容为 abc 的临时文件后同步读取 Base64。',
        '2. 查看日志中的实际返回值。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-15-004', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          log(`写入 abc：size=${file.size} B`);
          const result = file.base64Sync();
          log(`File.base64Sync 返回：${String(result)}`);
          check(result === 'YWJj', '同步 Base64 内容等于 YWJj。');
          return expected;
        })
      }
    />
  );
}
