// Source inventory. A matching identifier is a review lead, not proof of equivalent behavior.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { assessment, harmonySource, declarationReview } = require('./review.cjs');
const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(file, 'utf8');
const excluded = new Set([
  'node_modules',
  'oh_modules',
  'build',
  'dist',
  '__mocks__',
  '__fixtures__',
  'e2e',
  'fixtures',
  '__tests__',
  '__typetests__',
  'test',
  'tests',
  'android',
  'androidTest',
  'ios',
  'apple',
  '.cxx',
  '.hvigor',
  '.deps',
  'BuildProfile.ets',
]);
function files(dir, accept) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((item) => {
      if (excluded.has(item.name) || item.isSymbolicLink()) return [];
      const file = path.join(dir, item.name);
      return item.isDirectory() ? files(file, accept) : accept(file) ? [file] : [];
    })
    .sort();
}
function androidKeys(source) {
  const out = new Set();
  const keys =
    /\b(?:AsyncFunction|Function|Constant|Property|View|Class|Events|Name|Module|Constructor)(?:<[^\n(]+>)?\s*\(\s*"([\w.]+)"/g;
  for (const match of source.matchAll(keys)) out.add(match[1]);
  for (const match of source.matchAll(/\bEvents\s*\(([^)]*)\)/g)) {
    for (const event of match[1].matchAll(/"([\w.]+)"/g)) out.add(event[1]);
  }
  return out;
}
function review(source, file) {
  const result = new Map();
  function note(line, category, detail) {
    const id = String(line) + ':' + category;
    if (!result.has(id))
      result.set(id, { line, category, detail: detail.trim().replace(/\s+/g, ' ').slice(0, 115) });
  }
  const lines = source.split('\n');
  lines.forEach((text, index) => {
    if (
      /\b(?:TODO|FIXME|unimplemented|placeholder implementation|not implemented|stub only)\b|UNIMPL_NATIVE_METHOD\(/i.test(
        text
      )
    )
      note(index + 1, '标记', text);
    if (
      /(?:throw |reject\(|\.reject\(|failure\()/.test(text) &&
      /(?:[Uu]navailab|[Uu]nsupported|ERR_\w*(?:UNSUPPORTED|UNAVAILABLE)|not (?:yet )?(?:supported|available|implemented)|cannot pause|require.*installer)/i.test(
        text
      )
    )
      note(index + 1, '受限分支', text);
    if (
      /\b(?:(?:methods|syncMethods)\.set|AsyncFunction\d*|Function\d*)\(.+=>\s*(?:\{\s*\}|null|false|true|undefined|\[\])\s*\)/.test(
        text
      )
    )
      note(index + 1, '固定返回', text);
    if (
      /\b(?:public |private |protected |override |async )+\w+\([^()]*\)\s*(?::[^{}]+)?\s*\{\s*\}/.test(
        text
      )
    )
      note(index + 1, '空方法', text);
  });
  if (/\.[jt]sx?$/.test(file)) {
    const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    const visit = (node) => {
      if (ts.isThrowStatement(node)) {
        const detail = node.expression.getText(tree);
        if (
          /unavailab|unsupported|not supported|not implemented|requires? (?:a |the )?(?:native|local)|disabled|only available|remoteOnly/i.test(
            detail
          )
        ) {
          note(
            tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1,
            '受限分支',
            detail
          );
        }
      }
      if (ts.isFunctionLike(node) && node.body) {
        const expression = ts.isBlock(node.body)
          ? node.body.statements.length === 1 && ts.isReturnStatement(node.body.statements[0])
            ? node.body.statements[0].expression
            : null
          : node.body;
        const line = tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
        if (
          ts.isBlock(node.body) &&
          !node.body.statements.length &&
          !ts.isConstructorDeclaration(node)
        )
          note(line, '空方法', lines[line - 1]);
        if (
          expression &&
          /^(?:true|false|null|undefined|\[\]|\{\}|0|''|Promise\.resolve\((?:false|true|null|undefined)?\))$/.test(
            expression.getText(tree)
          )
        )
          note(line, '固定返回', lines[line - 1]);
      }
      ts.forEachChild(node, visit);
    };
    visit(tree);
  }
  return [...result.values()].sort((a, b) => a.line - b.line);
}
function inventory() {
  const app = path.join(root, 'apps/expo-example/src');
  const reports = new Map();
  const statuses = new Map();
  for (const line of read(path.join(__dirname, 'docs/DEVICE.md')).split('\n')) {
    const cols = line.split('|').map((col) => col.trim());
    if (!/^\d+$/.test(cols[2] || '')) continue;
    statuses.set(cols[1], new Set((cols[3] || '').split('、')));
  }
  for (const dir of fs.readdirSync(app)) {
    const folder = path.join(app, dir);
    if (!fs.existsSync(path.join(folder, 'meta.ts'))) continue;
    const pkg = read(path.join(folder, 'meta.ts')).match(
      /['"]?packageName['"]?:\s*['"]([^'"]+)/
    )?.[1];
    if (!pkg || reports.has(pkg))
      throw new Error('Missing or duplicate Expo package name in ' + folder);
    if (!statuses.has(dir)) throw new Error('Generate DEVICE.md first, missing ' + dir);
    const cases = files(path.join(folder, 'cases'), (f) => f.endsWith('.tsx')).map((f) =>
      path.basename(f, '.tsx')
    );
    const pending = cases.filter((id) => !statuses.get(dir)?.has(id));
    const api = path.join(folder, 'api.config.json');
    reports.set(pkg, {
      dir,
      cases,
      pending,
      apis: fs.existsSync(api) ? JSON.parse(read(api)).cases.length : 0,
    });
  }
  const rows = [];
  for (const pattern of ['packages/*/package.json', 'packages/@expo/*/package.json']) {
    for (const file of fs.globSync(pattern, { cwd: root }).sort()) {
      const dir = path.dirname(path.join(root, file)),
        m = JSON.parse(read(path.join(root, file))),
        name = m.harmony?.upstream ?? m.harmony?.alias ?? m.name;
      const platformDir = m.harmony?.companion
        ? path.join(root, 'apps/expo-example/node_modules', name)
        : dir;
      const android = files(path.join(platformDir, 'android/src/main'), (f) =>
        /\.(kt|java)$/.test(f)
      );
      const keys = new Set(android.flatMap((f) => [...androidKeys(read(f))]));
      const native = files(path.join(dir, 'harmony'), (f) => /\.(ets|cpp|cc|h)$/.test(f));
      if (name === 'expo-gl')
        native.push(...files(path.join(dir, 'common'), (f) => /\.(cpp|h)$/.test(f)));
      const js = files(
        dir,
        (f) =>
          /\.[jt]sx?$|\.cjs$/.test(f) &&
          !f.endsWith('.d.ts') &&
          !/\.(?:spec|test)\.[cm]?[jt]sx?$/.test(f) &&
          (harmonySource(f) ||
            (!android.length && !native.length) ||
            /['"]harmony['"]|\bHarmony[A-Z]/.test(read(f)))
      );
      const findings = [];
      const names = new Set();
      for (const f of [...native, ...js]) {
        const source = read(f);
        for (const key of source.match(/[\w.]+/g) ?? []) {
          names.add(key);
          names.add(key.split('.').at(-1));
        }
        for (const item of review(source, f))
          findings.push({ ...item, file: path.relative(root, f) });
      }
      // Audio and video both implement their player through the core module.
      // Index inherited names, but only count the file's findings in the core package.
      if (
        ['expo-audio', 'expo-video'].includes(name) &&
        js.some((f) => read(f).includes('expo-modules-core/src/HarmonyPlayer'))
      ) {
        const player = read(
          path.join(root, 'packages/expo-modules-core/overlay/src/HarmonyPlayer.ts')
        );
        for (const token of player.match(/\w+/g) ?? []) names.add(token);
      }
      rows.push({
        name,
        file: path.dirname(file),
        version: m.version,
        published: m.harmony?.alias || m.harmony?.upstream ? m.name : null,
        android: android.length,
        keys: keys.size,
        native: native.length,
        js: js.length,
        unresolved: [...keys].filter((n) => !names.has(n)).sort(),
        findings,
        tests: reports.get(name),
      });
    }
  }
  const orphans = [...reports.keys()].filter((key) => !rows.some((r) => r.name === key));
  if (orphans.length) throw new Error('Orphan example entries: ' + orphans.join(', '));
  return rows;
}
function render(rows) {
  const total = (key) => rows.reduce((n, r) => n + (r.tests?.[key]?.length ?? 0), 0);
  const findings = rows.flatMap((r) => r.findings);
  const dedicated = findings.filter((f) => harmonySource(f.file));
  const reviewed = dedicated.filter(assessment);
  const differing = rows.filter((row) => row.unresolved.length);
  const totals = new Map();
  for (const row of differing)
    for (const group of declarationReview(row.name, row.unresolved))
      totals.set(group.category, (totals.get(group.category) ?? 0) + group.keys.length);
  const lines = [
    '# SDK 57 鸿蒙源码与用例核对表',
    '',
    '由 `node tools/harmony/parity.cjs` 生成。覆盖 ' +
      rows.length +
      ' 个包，' +
      rows.filter((r) => r.android).length +
      ' 个有 Android 源文件。' +
      findings.length +
      ' 条静态线索。共匹配 ' +
      total('cases') +
      ' 个示例文件，其中 ' +
      total('pending') +
      ' 个没有应用内自动断言通过记录。',
    '',
    '鸿蒙目录和鸿蒙专用文件命中的 ' +
      dedicated.length +
      ' 条线索中，已逐项复核 ' +
      reviewed.length +
      ' 条。各项结论附在相应代码旁。另有 ' +
      (findings.length - dedicated.length) +
      ' 条来自共用代码、平台分支和工具链，未全部复核。复核只说明代码的作用和限制，不代表真机已验收。',
    '',
    '表中统计 android/src/main 下 Kotlin、Java 的文件数与不重复的字面量名称数。鸿蒙侧检查 ArkTS、C++、鸿蒙专用或含平台判断的 JS 文件。无原生工程时也扫描共用 JS。未命中表示在这些源文件中未找到同名标识符，匹配也不保证语义一致。动态注册、跨包实现、开发工具和第三方模块还需人工复核。',
    '',
    '受限分支包含平台不支持和条件不满足时的异常。标记包含待办和未实现标注。空方法与固定返回也会列出可选生命周期钩子、错误清理回调和合法常量。音视频名称匹配包括共享的 HarmonyPlayer，静态线索只在核心包中计一次。测试样例和 e2e 目录不参与静态统计。',
    '',
    '## 已复核的重点差异',
    '',
    '共有 ' +
      differing.length +
      ' 个包的 ' +
      differing.reduce((n, r) => n + r.unresolved.length, 0) +
      ' 个 Android 名称未直接命中。按名称归类为' +
      [...totals].map(([key, count]) => key + ' ' + count + ' 项').join('、') +
      '。同一功能可能对应多个名称，逐项依据见下方各包。替代实现仍需验证实际行为。',
    '',
    '| 范围 | 确认结果 | 验证边界 |',
    '|---|---|---|',
    '| 文件系统 | 对照 Android 目标路径规则，补充子目录、覆盖、只读资源及 legacy 复制 | 模拟 I/O 故障、符号链接与替换回滚另有本地测试 |',
    '| 图像 | 补充多源选图、GIF 帧、内存淘汰、磁盘上限、BlurHash 和 ThumbHash | 回调与像素尺寸可断言，动效和视觉正确性仍需目检 |',
    '| 视频 | 接入音轨、字幕轨与轨道事件，修复缩略图尺寸，复用手动页面的播放控制和全屏进入退出事件断言 | 多语言切换、字幕实际显示、公开网络、画中画及后台媒体另验 |',
    '| 字体 | 通过 FontCollection 注销本模块注册的字体，并同步更新 Expo 的字体清单 | 验证指定字体注销后重载。全量注销仅在本地隔离测试，未验证 RNOH 内部字体缓存释放 |',
    '| GL | 挂载原有 GLView 页面，运行着色器、像素回读、JPEG、WebP、PNG 截图和上下文卸载重建检查 | 相机实时纹理需要权限，图形外观另验 |',
    '| 共享引用 | UI Worklet 传递和释放图片引用，给持有原生播放器的 RN 线程发送播放命令 | 仅开放明确声明的异步指令，未覆盖任意自定义原生方法 |',
    '| 播放会话 | AVSession 绑定元数据、播放、暂停、跳转和后台任务 ID | 后台持续播放需开启 backgroundAudio。锁屏卡片、真实系统操作和音频采样仍需验证 |',
    '| 联系人 | 数字 ID 和 key 双向查询，按变更字段更新，支持地址、关系、组织、电话、日期等 | 本地隔离数据和示例合成快照，未访问私人通讯录 |',
    '| 日历与媒体库 | 日程重复规则、相对提醒、参会人、已有相册成员、图片 EXIF 和收藏 | 修改日程的系统页面和收藏写入要求 API 26，尚待授权数据实测 |',
    '| 通知 | 使用系统时区数据库计算复合日期，保留原生周期限制 | 不支持的周期规则会显式报错，未验证厂商推送到达 |',
    '| SQLite | remoteOnly 异步请求、游标处理、Hrana 3 事务查询和 v2 回退 | 仅本地协议测试，未验证真实服务。嵌入式副本同步和远程同步 API 未提供 |',
    '| 热更新 | 验证单段与 multipart 签名，按新清单哈希复用已确认版本的相同资源 | 仍需真实更新服务。未提供单文件二进制差分包和动态证书链 |',
    '| 后台与定位 | 持久化事件、前台重试、任务完成回执，结合静止信号和步频估算步行及跑步 | 未实现进程回收后的独立 JS 冷启动。跑步为低置信度估算，未实现骑行和车载分类 |',
    '| 平台专属能力 | 日历提醒事项、Apple Live Activities 与 Google Play 依赖保留能力判断 | 明确不支持的接口不计为可用能力 |',
    '',
    '## 逐包索引',
    '',
    '自动断言采用 [真机报告](DEVICE.md) 中匹配用例编号的 PASS 记录。未记录表示尚未核验。API 目录数表示可查阅条目。只有真实断言覆盖的行为可以判为通过。',
    '',
    '| 包 | Android 文件 / 声明 | 鸿蒙原生 / JS 文件 | 名称未命中 | 静态线索 | 通过 / 文件 | API 目录 |',
    '|---|---:|---:|---:|---:|---:|---:|',
  ];
  for (const r of rows) {
    const t = r.tests;
    lines.push(
      '| [' +
        r.name +
        '](../../../' +
        r.file +
        ') | ' +
        r.android +
        ' / ' +
        r.keys +
        ' | ' +
        r.native +
        ' / ' +
        r.js +
        ' | ' +
        r.unresolved.length +
        ' | ' +
        r.findings.length +
        ' | ' +
        (t ? t.cases.length - t.pending.length + ' / ' + t.cases.length : '—') +
        ' | ' +
        (t?.apis ?? '—') +
        ' |'
    );
  }
  lines.push('', '## 逐包复核', '');
  for (const r of rows) {
    if (!r.unresolved.length && !r.findings.length && !r.tests?.pending.length) continue;
    lines.push('### ' + r.name, '');
    for (const group of declarationReview(r.name, r.unresolved))
      lines.push(
        '**' +
          group.category +
          '**　' +
          group.keys.map((k) => '`' + k + '`').join('、') +
          '　' +
          group.note,
        ''
      );
    if (r.tests?.pending.length)
      lines.push(
        '待核验用例　' +
          r.tests.pending
            .map(
              (k) =>
                '[' + k + '](../../../apps/expo-example/src/' + r.tests.dir + '/cases/' + k + '.tsx)'
            )
            .join('、'),
        ''
      );
    for (const f of r.findings) {
      const result = assessment(f);
      lines.push(
        '- ' +
          f.category +
          ' [' +
          path.basename(f.file).replaceAll('[', '&#91;').replaceAll(']', '&#93;') +
          ' L' +
          f.line +
          '](../../../' +
          encodeURI(f.file).replaceAll('(', '%28').replaceAll(')', '%29') +
          '#L' +
          f.line +
          ') `' +
          f.detail.replaceAll('`', "'") +
          '`' +
          (result ? '　**' + result.category + '**　' + result.note : '')
      );
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd() + '\n';
}
function syncRoadmap(rows, check) {
  const file = path.join(__dirname, 'docs/ROADMAP.md');
  const original = read(file);
  const counts = new Map();
  const lines = original.split('\n').map((line) => {
    const columns = line.split('|');
    if (!/^\d{3}$/.test(columns[1]?.trim() ?? '')) return line;
    const pkg = columns[2].split('`')[1];
    const row = rows.find((r) => r.name === pkg);
    if (!row) throw new Error('Unknown roadmap entry ' + pkg);
    const size = row.tests?.cases.length ?? 0;
    const passed = size - (row.tests?.pending.length ?? 0);
    columns[5] = size ? ' ' + passed + '/' + size + ' ' : ' — ';
    counts.set(Number(columns[1]), { size, passed });
    return columns.join('|');
  });
  if (counts.size !== rows.length) throw new Error('Incomplete package roadmap');
  const sum = (from, to) => {
    let all = 0,
      pass = 0;
    for (let i = from; i <= to; i++) {
      const r = counts.get(i);
      all += r.size;
      pass += r.passed;
    }
    return all ? pass + '/' + all : '—';
  };
  const result = lines
    .map((line) => {
      const columns = line.split('|');
      const range = columns[2]?.trim().match(/^(\d+)–(\d+)$/);
      if (!range) return line;
      columns[5] = ' ' + sum(Number(range[1]), Number(range[2])) + ' ';
      return columns.join('|');
    })
    .join('\n')
    .replace(/本轮应用内断言汇总为 \d+\/\d+/, '本轮应用内断言汇总为 ' + sum(1, counts.size));
  if (original !== result) {
    if (check) throw new Error('Update roadmap totals with node tools/harmony/parity.cjs');
    fs.writeFileSync(file, result);
  }
}
if (require.main === module) {
  const rows = inventory();
  const dest = path.join(__dirname, 'docs/PARITY.md');
  const text = render(rows);
  syncRoadmap(rows, process.argv.includes('--check'));
  if (process.argv.includes('--check')) {
    if (read(dest) !== text) throw new Error('Update PARITY.md with node tools/harmony/parity.cjs');
  } else fs.writeFileSync(dest, text);
  console.log(text.split('\n')[2]);
}
module.exports = { inventory, review, androidKeys, render };
