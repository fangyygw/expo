
import { check, FileApiCase, shortUri, withTempDirectory } from '../FileCaseLayout';

const expected = '子目录存在且名称正确。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Directory.createDirectory"
      actionLabel="Directory.createDirectory"
      precondition={'示例应用可读写沙箱缓存目录（Paths.cache），无需任何权限；HarmonyOS / Android / iOS 真机或模拟器均可。'}
      steps={[
        '1. 点击「Directory.createDirectory」，页面在临时目录下新建「子目录」。',
        '2. 查看日志中的 name / exists / parentDirectory。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) =>
        withTempDirectory('F-13-002', log, async (root) => {
          const child = root.createDirectory('子目录');
          log(`createDirectory('子目录') → name=${child.name}，exists=${child.exists}`);
          log(`parentDirectory=${shortUri(child.parentDirectory.uri)}`);
          check(child.exists && child.name === '子目录', '子目录应存在且名称为「子目录」');
          return expected;
        })
      }
    />
  );
}
