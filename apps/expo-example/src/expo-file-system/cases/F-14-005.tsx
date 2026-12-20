import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '异步复制后源文件和副本均可读取。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.copy"
      actionLabel="File.copy"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.copy」，页面异步把内容为 abc 的 sample.txt 复制到 copy.txt。',
        '2. 查看日志中源与副本的内容与 MD5。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-14-005', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          const target = new API.File(root, 'copy.txt');
          await file.copy(target);
          log(`await copy() 后：源 exists=${file.exists}，副本内容=${target.textSync()}`);
          log(`源 MD5=${file.md5}，副本 MD5=${target.md5}`);
          check(file.exists && target.textSync() === 'abc' && file.md5 === target.md5, '源文件与副本均应可读且 MD5 一致');
          return expected;
        })
      }
    />
  );
}
