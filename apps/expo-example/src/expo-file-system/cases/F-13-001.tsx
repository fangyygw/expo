import * as API from 'expo-file-system';

import { check, FileApiCase, shortUri, withTempDirectory } from '../FileCaseLayout';

const expected = '目录已创建。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.create"
      actionLabel="Directory.create"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.create」，页面在沙箱缓存中新建 created 子目录。',
        '2. 查看「执行步骤日志」中的 URI 与 exists 变化（false → true）。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-13-001', log, async (root) => {
          const dir = new API.Directory(root, 'created');
          log(`创建前：exists=${dir.exists}，uri=${shortUri(dir.uri)}`);
          dir.create();
          log(`调用 create() 后：exists=${dir.exists}`);
          check(dir.exists, '目录创建后 exists 应为 true');
          dir.create({ idempotent: true });
          log('再次 create({ idempotent: true })：未抛错');
          return expected;
        })
      }
    />
  );
}
