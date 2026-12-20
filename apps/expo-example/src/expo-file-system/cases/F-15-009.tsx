import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '对象字段和类型保留。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.json"
      actionLabel="File.json"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.json」，页面写入 {"count":2,"ok":true} 后调用 json()。',
        '2. 查看日志中解析出的字段与类型。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-15-009', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write(JSON.stringify({ count: 2, ok: true }));
          log(`写入：${file.textSync()}`);
          const result = (await file.json()) as { count?: unknown; ok?: unknown };
          log(`json() → count=${String(result.count)}（${typeof result.count}），ok=${String(result.ok)}（${typeof result.ok}）`);
          check(result.count === 2 && result.ok === true, '对象字段和类型应保留');
          return expected;
        })
      }
    />
  );
}
