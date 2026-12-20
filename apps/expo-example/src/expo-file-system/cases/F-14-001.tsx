import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '空文件存在且大小为 0。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.create"
      actionLabel="File.create"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.create」，页面在临时目录中创建 sample.txt。',
        '2. 查看日志中创建前后 exists 与 size。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-14-001', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          log(`创建前：exists=${file.exists}`);
          file.create();
          log(`create() 后：exists=${file.exists}，size=${file.size}`);
          check(file.exists && file.size === 0, '空文件应存在且大小为 0');
          return expected;
        })
      }
    />
  );
}
