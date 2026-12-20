import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '同步移动后旧路径消失且内容保留。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.moveSync"
      actionLabel="File.moveSync"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.moveSync」，页面同步把 sample.txt 移到 moved.txt。',
        '2. 查看日志中旧路径 exists=false、实例 uri 更新为目标。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-14-008', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          const prior = new API.File(file.uri);
          const target = new API.File(root, 'moved.txt');
          file.moveSync(target);
          log(`moveSync() 后：旧路径 exists=${prior.exists}，实例 name=${file.name}，内容=${target.textSync()}`);
          check(!prior.exists && file.uri === target.uri && target.textSync() === 'abc', '旧路径应消失且内容保留');
          return expected;
        })
      }
    />
  );
}
