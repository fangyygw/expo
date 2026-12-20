import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '改名后旧路径消失且内容保留。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.rename"
      actionLabel="File.rename"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.rename」，页面把 sample.txt 改名为 renamed.txt。',
        '2. 查看日志中旧路径 exists=false、新名称与内容。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-14-009', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          const prior = new API.File(file.uri);
          file.rename('renamed.txt');
          log(`rename() 后：旧路径 exists=${prior.exists}，name=${file.name}，内容=${file.textSync()}`);
          check(!prior.exists && file.name === 'renamed.txt' && file.textSync() === 'abc', '旧路径应消失且内容保留');
          return expected;
        })
      }
    />
  );
}
