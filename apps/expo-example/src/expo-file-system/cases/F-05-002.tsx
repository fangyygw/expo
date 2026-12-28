import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '临时文件路径已不存在。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.delete"
      actionLabel="File.delete"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.delete」，页面创建 sample.txt（abc）后删除。',
        '2. 查看日志中删除前后 exists（true → false）。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-05-002', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          log(`删除前：exists=${file.exists}，size=${file.size}`);
          file.delete();
          log(`delete() 后：exists=${file.exists}`);
          check(!file.exists, '删除后文件不应存在');
          return expected;
        })
      }
    />
  );
}
