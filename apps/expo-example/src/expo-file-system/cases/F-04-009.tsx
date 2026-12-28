import * as API from 'expo-file-system';

import { check, FileApiCase, shortUri, withTempDirectory } from '../FileCaseLayout';

const expected = '异步移动后仅目标目录存在且引用指向目标。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.move"
      actionLabel="Directory.move"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.move」，页面异步把 original 移动为 destination。',
        '2. 查看日志中旧路径 exists=false、实例 uri 已更新为目标路径。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-04-009', log, async (root) => {
          const original = root.createDirectory('original');
          const destination = new API.Directory(root, 'destination');
          const before = new API.Directory(original.uri);
          await original.move(destination);
          log(`move() 后：旧路径 exists=${before.exists}，目标 exists=${destination.exists}`);
          log(`实例 uri=${shortUri(original.uri)}`);
          check(!before.exists && destination.exists && original.uri === destination.uri, '仅目标目录存在且实例引用应指向目标');
          return expected;
        })
      }
    />
  );
}
