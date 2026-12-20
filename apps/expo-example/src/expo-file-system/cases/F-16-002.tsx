import { Paths } from 'expo-file-system';

import { check, FileApiCase } from '../FileCaseLayout';

const expected =
  'Paths.join / relative / isAbsolute / normalize / dirname / basename / extname / parse 全部返回符合 POSIX 预期的结果。';

export default function TestCase() {
  return (
    <FileApiCase
      title="Paths 路径工具方法"
      actionLabel="校验 Paths 路径工具"
      precondition="无需额外权限或文件读写；HarmonyOS / Android / iOS / Web 均可运行。"
      steps={[
        '1. 点击「校验 Paths 路径工具」，依次调用 join、relative、isAbsolute、normalize、dirname、basename、extname、parse。',
        '2. 在「执行步骤日志」查看每项方法的输入与返回值。',
        '3. 在 Result 中核对自动判定结果。',
      ]}
      expected={expected}
      verify={(log) => {
        const joined = Paths.join('/sandbox', 'alpha', 'beta.tar.gz');
        log(`join('/sandbox', 'alpha', 'beta.tar.gz') => ${joined}`);
        check(joined === '/sandbox/alpha/beta.tar.gz', `join 结果异常: ${joined}`);

        const rel = Paths.relative('/sandbox/alpha', '/sandbox/alpha/sub/file.txt');
        log(`relative('/sandbox/alpha', '/sandbox/alpha/sub/file.txt') => ${rel}`);
        check(rel === 'sub/file.txt', `relative 结果异常: ${rel}`);

        const absTrue = Paths.isAbsolute('/sandbox/alpha');
        const absFalse = Paths.isAbsolute('relative/path.txt');
        log(`isAbsolute('/sandbox/alpha')=${absTrue}, isAbsolute('relative/path.txt')=${absFalse}`);
        check(absTrue === true && absFalse === false, 'isAbsolute 结果异常');

        const norm = Paths.normalize('/sandbox/a/../b//c/./file.txt');
        log(`normalize('/sandbox/a/../b//c/./file.txt') => ${norm}`);
        check(norm === '/sandbox/b/c/file.txt', `normalize 结果异常: ${norm}`);

        const dir = Paths.dirname('/sandbox/b/c/file.txt');
        const base = Paths.basename('/sandbox/b/c/file.txt');
        const baseNoExt = Paths.basename('/sandbox/b/c/file.txt', '.txt');
        const ext = Paths.extname('/sandbox/b/c/file.txt');
        const parsed = Paths.parse('/sandbox/b/c/file.txt');

        log(`dirname => ${dir}`);
        log(`basename => ${base} (去后缀: ${baseNoExt})`);
        log(`extname => ${ext}`);
        log(`parse => ${JSON.stringify(parsed)}`);

        check(dir === '/sandbox/b/c', `dirname 异常: ${dir}`);
        check(base === 'file.txt' && baseNoExt === 'file', `basename 异常: ${base}`);
        check(ext === '.txt', `extname 异常: ${ext}`);
        check(
          parsed.name === 'file' && parsed.ext === '.txt' && parsed.base === 'file.txt',
          `parse 异常: ${JSON.stringify(parsed)}`
        );

        return '8 个 Paths 路径工具方法断言全部通过。';
      }}
    />
  );
}
