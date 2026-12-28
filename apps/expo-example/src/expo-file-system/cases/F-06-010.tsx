import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '句柄可读取文件大小，关闭后文件仍存在。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.open"
      actionLabel="File.open"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.open」，页面打开长度为 3 字节的临时文件句柄。',
        '2. 查看日志中句柄的 size / offset，以及 close() 后 offset=null。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-06-010', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          const handle = file.open();
          try {
            log(`open() → size=${handle.size}，offset=${handle.offset}`);
            check(handle.size === 3, '句柄文件大小应为 3。');
          } finally {
            handle.close();
          }
          log(`close() 后：文件 exists=${file.exists}`);
          check(file.exists, '关闭句柄后文件应仍存在');
          return expected;
        })
      }
    />
  );
}
