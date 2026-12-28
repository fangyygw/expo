import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '同步复制保留源目录和文件内容。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.copySync"
      actionLabel="Directory.copySync"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.copySync」，页面同步复制 original 目录（含 sample.txt=demo）。',
        '2. 查看日志中复制前后源与副本的 exists 与内容。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-04-008', log, async (root) => {
          const original = root.createDirectory('original');
          original.createFile('sample.txt', null).write('demo');
          const destination = new API.Directory(root, 'destination');
          original.copySync(destination);
          const copied = new API.File(destination, 'sample.txt');
          log(`copySync() 后：original.exists=${original.exists}，destination.exists=${destination.exists}，副本内容=${copied.textSync()}`);
          check(original.exists && copied.textSync() === 'demo', '源目录应保留且副本内容为 demo');
          return expected;
        })
      }
    />
  );
}
