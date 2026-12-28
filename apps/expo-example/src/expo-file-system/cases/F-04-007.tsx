import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '源目录保留且副本内容正确。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.copy"
      actionLabel="Directory.copy"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.copy」，页面异步复制 original 目录（含 sample.txt=demo）到 destination。',
        '2. 查看日志中复制前后源与副本的 exists 与内容。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-04-007', log, async (root) => {
          const original = root.createDirectory('original');
          original.createFile('sample.txt', null).write('demo');
          const destination = new API.Directory(root, 'destination');
          log(`复制前：destination.exists=${destination.exists}`);
          await original.copy(destination);
          const copied = new API.File(destination, 'sample.txt');
          log(`await copy() 后：original.exists=${original.exists}，副本内容=${copied.textSync()}`);
          check(original.exists && copied.textSync() === 'demo', '源目录应保留且副本内容为 demo');
          return expected;
        })
      }
    />
  );
}
