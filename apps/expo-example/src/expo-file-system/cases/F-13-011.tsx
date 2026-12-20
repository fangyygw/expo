import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '旧路径消失且新目录存在。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.rename"
      actionLabel="Directory.rename"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.rename」，页面把 before 子目录改名为 after。',
        '2. 查看日志中旧路径 exists=false、新名称 after。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-13-011', log, async (root) => {
          const child = root.createDirectory('before');
          const previous = new API.Directory(child.uri);
          child.rename('after');
          log(`rename('after') 后：旧路径 exists=${previous.exists}，新 name=${child.name}，exists=${child.exists}`);
          check(!previous.exists && child.exists && child.name === 'after', '旧路径应消失且新目录 after 存在');
          return expected;
        })
      }
    />
  );
}
