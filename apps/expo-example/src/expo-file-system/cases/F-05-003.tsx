import * as API from 'expo-file-system';

import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '写入的 UTF-8 文本可完整读回，append 追加生效。';

export default function TestCase() {
  return (
    <FileApiCase
      title="File.write"
      actionLabel="File.write"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「File.write」，页面先写入 abc，再覆盖写入「测试内容」，再以 append 追加「🙂」。',
        '2. 查看日志中每一步读回的文本与字节数。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-05-003', log, async (root) => {
          const file = new API.File(root, 'sample.txt');
          file.create();
          file.write('abc');
          log(`write('abc') → ${file.textSync()}（${file.size} B）`);
          file.write('测试内容');
          log(`write('测试内容') 覆盖 → ${file.textSync()}（${file.size} B）`);
          check(file.textSync() === '测试内容', '覆盖写入后应读回「测试内容」');
          file.write('🙂', { append: true });
          log(`write('🙂', { append: true }) → ${file.textSync()}（${file.size} B）`);
          check(file.textSync() === '测试内容🙂', '追加后应读回「测试内容🙂」');
          return expected;
        })
      }
    />
  );
}
