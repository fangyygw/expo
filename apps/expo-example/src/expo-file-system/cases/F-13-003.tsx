
import { check, FileApiCase, withTempDirectory } from '../FileCaseLayout';

const expected = '新文件存在且名称正确。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.createFile"
      actionLabel="Directory.createFile"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.createFile」，页面在临时目录中创建 example.txt（MIME 为 text/plain）。',
        '2. 查看日志中的 name / size / type。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-13-003', log, async (root) => {
          const child = root.createFile('example.txt', 'text/plain');
          log(`createFile('example.txt', 'text/plain') → name=${child.name}，exists=${child.exists}`);
          log(`size=${child.size}，type=${child.type}`);
          check(child.exists && child.name === 'example.txt', '新文件应存在且名称为 example.txt');
          check(child.size === 0, `新文件大小应为 0，实际 ${child.size}`);
          return expected;
        })
      }
    />
  );
}
