
import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '临时目录已删除。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.delete"
      actionLabel="Directory.delete"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.delete」，页面创建 to-delete 目录（内含一个文件）后删除。',
        '2. 查看日志中删除前后 exists 变化（true → false）。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-04-004', log, async (root) => {
          const target = root.createDirectory('to-delete');
          target.createFile('inner.txt', null).write('x');
          log(`删除前：exists=${target.exists}，list=${target.list().length} 项`);
          target.delete();
          log(`删除后：exists=${target.exists}`);
          check(!target.exists, '删除后目录不应存在');
          return expected;
        })
      }
    />
  );
}
