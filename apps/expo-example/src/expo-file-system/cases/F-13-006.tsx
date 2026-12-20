import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '列出新建的文件和子目录。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.list"
      actionLabel="Directory.list"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.list」，页面在临时目录中创建 first.txt 和 second 子目录。',
        '2. 查看日志中 list() 返回的每一项名称与类型。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-13-006', log, async (root) => {
          root.createFile('first.txt', null);
          root.createDirectory('second');
          const entries = root.list();
          for (const entry of entries) {
            log(`list 项：${entry.name}（${entry instanceof API.Directory ? 'Directory' : 'File'}）`);
          }
          const names = entries.map((entry) => entry.name).sort();
          check(names.join(',') === 'first.txt,second', `应列出 first.txt,second，实际 ${names.join(',')}`);
          check(entries.some((entry) => entry instanceof API.Directory && entry.name === 'second'), 'second 应为 Directory 实例');
          return expected;
        })
      }
    />
  );
}
