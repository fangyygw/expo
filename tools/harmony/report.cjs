// Only publish case IDs and status, never raw hilog output.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const app = path.resolve(__dirname, '../../apps/expo-example');
const report = JSON.parse(
  fs.readFileSync(path.join(require('./build-hap.cjs').hostDirectory(app), 'results.json'), 'utf8')
);
const evidenceDir = path.resolve(__dirname, '../../.expo/harmony-evidence');
const routerFile = path.join(evidenceDir, 'router.json');
if (process.argv.includes('--router')) {
  const host = require('./build-hap.cjs').hostDirectory(app);
  const hap = path.join(host, 'entry/build/default/outputs/default/entry-default-signed.hap');
  if (
    !report.ui ||
    createHash('sha256').update(fs.readFileSync(hap)).digest('hex') !== report.sha256
  )
    throw new Error('Run the foreground verification with this signed HAP first');
  const dir = path.resolve(__dirname, '../../.expo/harmony-tools');
  const log = path.join(dir, 'router-guard-device.log');
  const text = fs.readFileSync(log, 'utf8');
  const date = fs.statSync(log).mtime;
  const captures = ['demo', 'count', 'path', 'return', 'split', 'detail', 'back'];
  if (
    !/^PASS tabs$/m.test(text) ||
    !/^PASS split$/m.test(text) ||
    captures.some((name) => {
      const file = fs.statSync(path.join(dir, 'nested-' + name + '.jpeg'));
      return !file.size || file.mtimeMs < Date.parse(report.timestamp) || file.mtime > date;
    })
  )
    throw new Error('Missing or stale tabs and split check on the current app');
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(
    routerFile,
    JSON.stringify({
      sha256: report.sha256,
      assertions: report.timestamp,
      checked: date.toISOString(),
    }) + '\n'
  );
}
const router = fs.existsSync(routerFile) ? JSON.parse(fs.readFileSync(routerFile, 'utf8')) : null;
const checkedRouter = router?.sha256 === report.sha256 && router.assertions === report.timestamp;
const ordinaryFile = path.join(evidenceDir, 'ordinary.json');
const ordinary = fs.existsSync(ordinaryFile)
  ? JSON.parse(fs.readFileSync(ordinaryFile, 'utf8'))
  : null;
if (ordinary && ordinary.assertionsSha256 === report.sha256) {
  const count = (status) => report.rows.filter((row) => row.status === status).length;
  const total = report.rows.length;
  const expected =
    '检查结束 ' +
    total +
    '/' +
    total +
    ' · PASS ' +
    count('PASS') +
    ' · FAIL ' +
    count('FAIL') +
    ' · 条件不足 ' +
    count('BLOCKED');
  if (
    ordinary.homeCount !== report.modules ||
    ordinary.summary !== expected ||
    !ordinary.navigation.includes('PASS left edge, right edge, system back key')
  )
    throw new Error('Ordinary app UI and assertion run differ');
  report.ordinary = ordinary;
}
const src = path.join(app, 'src');
const entries = fs
  .readdirSync(src)
  .filter((p) => fs.existsSync(path.join(src, p, 'meta.ts')))
  .sort();
const key = (r) => r.module + '/' + r.id;
const runs = new Map(report.rows.map((row) => [key(row), row.status]));
const pending = [];
const table = [];
let total = 0;
for (const name of entries) {
  const ids = fs
    .readdirSync(path.join(src, name, 'cases'))
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => file.slice(0, -4))
    .sort();
  const group = { PASS: [], FAIL: [], BLOCKED: [], pending: [] };
  for (const id of ids) {
    const k = name + '/' + id;
    const status = runs.get(k) ?? 'pending';
    group[status].push(id);
    if (status === 'pending') pending.push(k);
    runs.delete(k);
    total++;
  }
  table.push(
    '| ' +
      [name, ids.length, ...Object.values(group).map((ids) => ids.join('、') || '—')].join(' | ') +
      ' |'
  );
}
if (
  total !== report.components ||
  entries.length !== report.modules ||
  runs.size ||
  report.rows.length + pending.length !== total
)
  throw new Error('Device run and case inventory differ');
const passed = report.rows.filter((row) => row.status === 'PASS').length;
const lines = [
  '# Expo SDK 57 鸿蒙真机用例记录',
  '',
  report.ordinary
    ? '在普通签名包的首页、模块和用例页核对了实际内容。首页显示 ' +
      report.ordinary.homeCount +
      ' 个测试入口。点击“真机验证”后运行的屏幕汇总与独立验证包逐项日志相符。两次运行使用不同的包，下面的逐项状态来自验证包。\n\n' +
      report.ordinary.summary +
      '\n\n普通包验收时间为 ' +
      report.ordinary.timestamp +
      '，SHA-256 为 `' +
      report.ordinary.sha256 +
      '`。'
    : report.screenPending
      ? '**结果页前台验收未完成。** 已在前台从首页进入验证页并启动测试。逐项结果取自本次签名包的应用日志，最终读取屏幕汇总时设备已锁屏。'
      : report.ui
        ? '已核对前台首页显示的 ' +
          report.ui.homeCount +
          ' 个测试入口。通过真机点击进入验证页并运行，屏幕汇总与逐项日志一致。\n\n' +
          report.ui.summary
        : '**本轮仅有应用内断言记录，未进行前台界面验收，不能据此判断首页可见。**',
  '',
  ...((report.ordinary?.navigation ?? report.ui?.navigation ?? report.navigation)
    ? [
        '原生导航检查通过。下面三个编号依次对应首页、模块页和用例页的 ArkUI 页面实例。左右边缘手势分别退回原模块页和原首页，验证页的系统返回键也回到同一个首页。检查期间应用进程保持前台。',
        '',
        '```text',
        report.ordinary?.navigation ?? report.ui?.navigation ?? report.navigation,
        '```',
        '',
      ]
    : []),
  '本轮运行时间为 ' + report.timestamp + '，设备为 HarmonyOS 真机，应用使用独立签名调试包。',
  '',
  '验证包 SHA-256 为 `' + report.sha256 + '`。',
  '',
  '共 ' +
    entries.length +
    ' 个入口，' +
    total +
    ' 份用例。自动执行 ' +
    report.rows.length +
    ' 项，通过 ' +
    passed +
    ' 项，另有 ' +
    pending.length +
    ' 项未列入自动断言。',
  ...(report.ordinary?.router || checkedRouter
    ? [
        '',
        (checkedRouter ? '另在相同验证包操作了' : '另在普通签名包操作了') +
          ' expo-router 的 F-11-001。切换到路径标签再返回，计数保持为 1。窄屏分栏选择第二个项目，详情显示 B。系统返回先恢复主栏，再回到原用例。宽屏分栏和其他手势仍需验证。该项单列，未计入自动断言。',
      ]
    : []),
  '',
  ...(report.inventory
    ? [
        '应用内实际加载了 ' +
          (report.inventory.entries - report.inventory.unloaded.length) +
          ' / ' +
          report.inventory.entries +
          ' 个入口，找到 ' +
          report.inventory.found +
          ' / ' +
          report.inventory.declared +
          ' 个顶层导出。另有 ' +
          report.inventory.indirect +
          ' 个通过工厂、Hook 或全局对象使用的类型。只检查入口加载和名称存在性，未自动调用每个成员。',
        '',
        ...(report.inventory.unloaded.length
          ? ['未加载的入口　' + report.inventory.unloaded.join('、'), '']
          : []),
        ...(report.inventory.missing.length
          ? ['未找到的顶层名称　' + report.inventory.missing.join('、'), '']
          : []),
      ]
    : []),
  '以上仅按独立 TSX 用例文件统计。按 SDK 声明生成的 [公开 API 交互页](../../../apps/expo-example/PUBLIC_API.md) 单独统计，没有按可检索条目推算通过率。',
  '',
  '自动检查包括组件加载、方法注册、权限状态和实际功能断言。组件加载检查只验证模块能导入及组件能找到。含目检步骤的用例仅统计已执行的代码断言。',
  '',
  '复选框布局、字体的注销和重新加载、GL 视图渲染及卸载重建、视频全屏往返通过挂载现有页面运行。验证器调用已启用的按钮回调或等待原生视图的初始化事件，读取用例断言结果。按钮回调不验证物理触摸是否命中控件，屏幕视觉效果也需另验。',
  '',
  '数据库测试覆盖参数绑定、事务回滚、备份和会话变更集。GL 测试覆盖 UI 线程与离屏像素、合成帧纹理上传、截图文件头和帧缓冲恢复。本轮未操作真实相机。图片与视频检查使用内置样本并挂载真实视图，GIF 检查包含加载事件和启停调用，未逐帧目检。后台任务使用示例探针投递，核对前台状态、JS 执行器和完成回执，未等待系统周期唤醒。未申请新权限，未自动操作系统授权弹窗。',
  '',
  '通讯录使用合成字段快照，日历验证错误时间范围，媒体库使用合成图片和分页边界。三者均未写入系统记录。AVSession 检查覆盖设置元数据、清理以及释放后的错误，未验证锁屏卡片和持续后台播放。示例中 F-11 的权限操作单独列出。',
  '',
  '每行编号对应 `apps/expo-example/src/<模块>/cases/<编号>.tsx`。原生声明差异另见 [Android 对照](ANDROID.md)。',
  '',
  '| 模块 | 用例数 | 断言通过 | 失败 | 前提不足 | 未列入自动断言 |',
  '| --- | ---: | --- | --- | --- | --- |',
  ...table,
  '',
];
fs.writeFileSync(path.join(__dirname, 'docs/DEVICE.md'), lines.join('\n'));
const distribution = path.join(__dirname, 'docs/DISTRIBUTION.md');
const previous = fs.readFileSync(distribution, 'utf8');
const next = previous.replace(
  /--report results\.json --expected \d+/,
  '--report results.json --expected ' + report.rows.length
);
if (previous !== next) fs.writeFileSync(distribution, next);
console.log(passed, report.rows.length, pending.length, total);
