// Static comparison only. Source declarations cannot establish runtime behavior.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../../packages');
const read = (file) => fs.readFileSync(file, 'utf8');
const directories = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => path.join(dir, item.name));
function kotlin(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const file = path.join(dir, item.name);
    return item.isDirectory() ? kotlin(file) : item.name.endsWith('.kt') ? [file] : [];
  });
}
const report = [
  '# Android 与 HarmonyOS 原生声明对照',
  '',
  '范围为 packages 和 packages/@expo 下带 android 目录的包。只统计 Android Kotlin 模块中与 Name 同层的字面量函数和常量，以及鸿蒙配置注册的 ArkTS 类。缺项需复查 JS 适配、动态声明和平台差异。',
  '',
  '同名不代表接口行为一致。此表未核验返回值、错误、事件、原生视图、共享对象、生命周期和权限。真机实际执行范围见 [用例记录](DEVICE.md)。',
  '',
  '| 包 | Android 配置类数 | 鸿蒙配置类数 | 未找到同名原生声明或需复核 |',
  '| --- | ---: | ---: | --- |',
];
let registered = 0;
let packages = 0;
for (const dir of [...directories(root), ...directories(path.join(root, '@expo'))].sort()) {
  if (!fs.existsSync(path.join(dir, 'android'))) continue;
  const name = path.relative(root, dir);
  const file = path.join(dir, 'expo-module.config.json');
  let config = {};
  if (fs.existsSync(file)) {
    const raw = read(file);
    if (!raw.includes('<%')) config = JSON.parse(raw);
  }
  const classes = config.harmony?.modules ?? [];
  registered += classes.length;
  if (classes.length) packages++;
  const native = new Map();
  for (const cls of classes) {
    let src = read(path.join(dir, 'harmony/library/src/main/ets', cls + '.ets'));
    const parent = src.match(/extends (\w+)\s*\{/)?.[1];
    if (
      parent &&
      parent !== 'ExpoModule' &&
      fs.existsSync(path.join(dir, 'harmony/library/src/main/ets', parent + '.ets'))
    ) {
      src += '\n' + read(path.join(dir, 'harmony/library/src/main/ets', parent + '.ets'));
    }
    const id = src.match(/public (?:override )?name: string = '([^']+)'/)?.[1];
    if (!id) throw new Error('No module name in ' + cls);
    native.set(
      id,
      new Set(
        [...src.matchAll(/this\.(?:methods\.set\(|syncMethods\.set\(|constants\[)'([^']+)'/g)].map(
          (m) => m[1]
        )
      )
    );
  }
  const gaps = [];
  let count = 0;
  for (const kt of kotlin(path.join(dir, 'android/src/main'))) {
    const text = read(kt);
    const marker = text.match(/^( +)Name\(\s*"([\w.]+)"\s*\)/m);
    if (!marker || !text.includes('ModuleDefinition')) continue;
    const id = marker[2];
    const methods = new RegExp(
      '^' + marker[1] + '(?:AsyncFunction|Function|Constant)(?:<[^\\n(]+>)?\\(\\s*"(\\w+)"',
      'gm'
    );
    const keys = [...text.matchAll(methods)].map((m) => m[1]);
    count += keys.length;
    if (!native.has(id)) gaps.push(id);
    else gaps.push(...keys.filter((key) => !native.get(id).has(key)).map((key) => id + '.' + key));
  }
  const result = gaps.length
    ? gaps.map((gap) => '`' + gap + '`').join('、')
    : count && classes.length
      ? '已扫描的名称无缺项，行为未核验'
      : '需人工核对工具链、视图或动态注册';
  report.push(
    '| ' +
      name +
      ' | ' +
      (config.android?.modules?.length ?? 0) +
      ' | ' +
      classes.length +
      ' | ' +
      result +
      ' |'
  );
}
fs.writeFileSync(path.join(__dirname, 'ANDROID.md'), report.join('\n') + '\n');
console.log({ packages, registered, rows: report.length - 8 });
