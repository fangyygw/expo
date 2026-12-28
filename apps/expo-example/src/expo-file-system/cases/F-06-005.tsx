import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '缓冲区包含 a、b、c 的三个字节。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.arrayBuffer"
      actionLabel="File.arrayBuffer"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.arrayBuffer」，页面写入内容为 abc 的临时文件后读取 ArrayBuffer。',
        '2. 查看日志中的实际返回值。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-06-005', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          log(`写入 abc：size=${file.size} B`);
          const result = new Uint8Array(await file.arrayBuffer()).join(',');
          log(`File.arrayBuffer 返回：${String(result)}`);
          check(result === '97,98,99', '缓冲区包含 a、b、c 的三个字节。');
          return expected;
        })
      }
    />
  );
}
