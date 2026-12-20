import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '同步字节读取为 97、98、99。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.bytesSync"
      actionLabel="File.bytesSync"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.bytesSync」，页面写入内容为 abc 的临时文件后同步读取字节。',
        '2. 查看日志中的实际返回值。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-15-007', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          log(`写入 abc：size=${file.size} B`);
          const result = file.bytesSync().join(',');
          log(`File.bytesSync 返回：${String(result)}`);
          check(result === '97,98,99', '同步字节读取为 97、98、99。');
          return expected;
        })
      }
    />
  );
}
