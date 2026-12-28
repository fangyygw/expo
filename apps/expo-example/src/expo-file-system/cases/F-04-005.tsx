import * as API from 'expo-file-system';
import { Platform } from 'react-native';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '目录信息包含正确 URI、文件列表与递归大小；不存在的目录返回 exists=false。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.info"
      actionLabel="Directory.info"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.info」，页面向临时目录写入 a.txt（3 字节）与 sub/b.txt（2 字节）。',
        '2. 查看日志中 info() 返回的 exists / uri / size / files。',
        '3. 再对不存在的目录调用 info()，核对 exists=false。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-04-005', log, async (root) => {
          root.createFile('a.txt', null).write('abc');
          const flatInfo = root.info();
          log(`单层 info() → exists=${flatInfo.exists}，size=${flatInfo.size}`);
          check(flatInfo.size === 3, `单层目录大小应为 3 字节，实际 ${flatInfo.size}`);
          root.createDirectory('sub').createFile('b.txt', null).write('de');
          const info = root.info();
          log(`info() → exists=${info.exists}，size=${info.size}，files=${JSON.stringify(info.files)}`);
          const normalizeUri = (u?: string) => (u ?? '').replace(/\/+$/, '');
          check(
            info.exists && normalizeUri(info.uri) === normalizeUri(root.uri),
            `目录信息应包含正确 URI（info=${info.uri}，root=${root.uri}）`
          );
          check((info.files ?? []).slice().sort().join(',') === 'a.txt,sub', 'files 应为 a.txt,sub');
          if (Platform.OS === 'ios') {
            check(
              typeof info.size === 'number' && info.size >= 5 && info.size > (flatInfo.size ?? 0),
              `iOS 含子目录大小应 >= 5 字节（含 APFS 子目录项元数据），实际 ${info.size}`
            );
          } else {
            check(info.size === 5, `递归大小应为 5 字节，实际 ${info.size}`);
          }
          const missing = new API.Directory(root, 'missing').info();
          log(`不存在目录 info() → ${JSON.stringify(missing)}`);
          check(missing.exists === false, '不存在的目录应返回 exists=false');
          return expected;
        })
      }
    />
  );
}
