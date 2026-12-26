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
  '范围包括工具链源码和已安装的官方 Android 依赖，对照 packages 中的鸿蒙伴生实现。只统计 Android Kotlin 模块中与 Name 同层的字面量函数和常量，以及鸿蒙配置注册的 ArkTS 类。缺项需复查 JS 适配、动态声明和平台差异。',
  '',
  '同名不代表接口行为一致。此表未核验返回值、错误、事件、原生视图、共享对象、生命周期和权限。真机实际执行范围见 [用例记录](DEVICE.md)。',
  '',
  '| 包 | Android 配置类数 | 鸿蒙配置类数 | 未找到同名原生声明或需复核 |',
  '| --- | ---: | ---: | --- |',
];
let registered = 0;
let packages = 0;
const upstreamByDir = new Map(
  Object.entries(require('./companion/modules.json')).map(([name, key]) => [key, name])
);
const sdk = [...directories(root), ...directories(path.join(root, '@expo'))].map((dir) => {
  const key = path.relative(root, dir).split(path.sep).join('/');
  const name = upstreamByDir.get(key);
  return {
    dir,
    name: name ?? key,
    android: name ? path.resolve(root, '../apps/expo-example/node_modules', name) : dir,
  };
});
function metadata(dir) {
  const file = path.join(dir, 'expo-module.config.json');
  if (!fs.existsSync(file)) return {};
  const raw = read(file);
  return raw.includes('<%') ? {} : JSON.parse(raw);
}
for (const { name, dir, android } of sdk.sort((a, b) => a.name.localeCompare(b.name))) {
  if (!fs.existsSync(path.join(android, 'android'))) continue;
  const config = { ...metadata(dir), android: metadata(android).android };
  const classes = config.harmony?.modules ?? [];
  registered += classes.length;
  if (classes.length) packages++;
  const native = new Map();
  for (const cls of classes) {
    const etsDir = path.join(dir, 'harmony/library/src/main/ets');
    const ownSrc = read(path.join(etsDir, cls + '.ets'));
    let src = ownSrc;
    const parent = ownSrc.match(/extends (\w+)\s*\{/)?.[1];
    if (
      parent &&
      parent !== 'ExpoModule' &&
      parent !== 'Module' &&
      fs.existsSync(path.join(etsDir, parent + '.ets'))
    ) {
      src += '\n' + read(path.join(etsDir, parent + '.ets'));
    }
    for (const helper of ['./AudioRecorder', './AudioStream']) {
      const helperFile = path.join(etsDir, helper.slice(2) + '.ets');
      if (src.includes("'" + helper + "'") && fs.existsSync(helperFile)) {
        src += '\n' + read(helperFile);
      }
    }
    if (src.includes('bindPlayer(')) {
      src +=
        '\n' +
        read(
          path.join(root, 'expo-modules-core/harmony/library/src/main/ets/ExpoMedia.ets')
        );
    }
    const id =
      ownSrc.match(/\b(?:Name|this\.defineSensor)\(\s*'([^']+)'\s*\)/)?.[1] ??
      ownSrc.match(/moduleName\(\)\s*:\s*string\s*\{\s*return\s*'([^']+)'/)?.[1] ??
      ownSrc.match(/public (?:override )?name: string = '([^']+)'/)?.[1] ??
      src.match(/\b(?:Name|this\.defineSensor)\(\s*'([^']+)'\s*\)/)?.[1] ??
      src.match(/moduleName\(\)\s*:\s*string\s*\{\s*return\s*'([^']+)'/)?.[1] ??
      src.match(/public (?:override )?name: string = '([^']+)'/)?.[1];
    if (!id) throw new Error('No module name in ' + cls);
    const keys = new Set();
    for (const m of src.matchAll(
      /\b(?:AsyncFunction\d*|Function\d*|Constant)(?:<[^(\n]+>)?\(\s*'([^']+)'/g
    )) {
      keys.add(m[1]);
    }
    for (const block of src.matchAll(/\bConstants\(\s*\{([^}]*)\}/g)) {
      for (const m of block[1].matchAll(/'([^']+)'\s*:/g)) {
        keys.add(m[1]);
      }
    }
    for (const m of src.matchAll(
      /this\.(?:methods\.set\(|syncMethods\.set\(|constants\[)'([^']+)'/g
    )) {
      keys.add(m[1]);
    }
    native.set(id, keys);
  }
  const gaps = [];
  let count = 0;
  for (const kt of kotlin(path.join(android, 'android/src/main'))) {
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
fs.writeFileSync(path.join(__dirname, 'docs/ANDROID.md'), report.join('\n') + '\n');
console.log({ packages, registered, rows: report.length - 8 });
