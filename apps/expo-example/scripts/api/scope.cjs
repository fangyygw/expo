// Every workspace package needs either a device route or an explicit verification target.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const source = path.join(root, 'src');
const packages = path.resolve(root, '../../packages');
const native = new Set([
  'expo-json-utils',
  'expo-structured-headers',
  'expo-manifests',
  'expo-updates-interface',
  'unimodules-app-loader',
  'expo-dev-menu-interface',
  'expo-dev-launcher',
  'expo-image-loader',
]);
exports.native = native;

const targets = [
  ['已从 expo/devtools 导出，见 expo 目录', '@expo/devtools'],
  ['由 Metro 入口安装运行时，随应用启动验证，没有独立 JS 导出', '@expo/metro-runtime'],
  [
    '仅提供 Apple 的 Swift JSI 接口，JS 主入口导出 null。鸿蒙的 JS 桥由 expo-modules-core 与 RNOH 提供',
    'expo-modules-jsi',
  ],
  [
    '通过主机构建、依赖解析与应用启动验证',
    '@expo/cli @expo/config @expo/config-plugins @expo/env @expo/fingerprint @expo/image-utils @expo/inline-modules @expo/json-file @expo/local-build-cache-provider @expo/metro-config @expo/metro-file-map @expo/package-manager @expo/prebuild-config @expo/require-utils @expo/schema-utils @expo/schemer babel-preset-expo expo-build-properties expo-module-scripts expo-modules-autolinking patch-project',
  ],
  [
    '在主机验证项目生成、安装与诊断命令',
    'create-expo create-expo-module create-expo-nightly expo-codemod expo-doctor expo-env-info expo-module-template install-expo-modules submit-expo-feedback uri-scheme',
  ],
  [
    '在主机执行静态检查、类型检查或测试框架',
    '@expo/config-types eslint-config-expo eslint-config-universe eslint-plugin-expo expo-modules-test-core expo-test-runner expo-type-information jest-expo',
  ],
  ['在服务端验证请求、响应和路由', '@expo/router-server expo-server'],
  ['在主机验证 Apple 平台工程或证书工具', '@expo/osascript @expo/pkcs12 @expo/plist pod-install'],
];
function scope(check) {
  const rows = new Map();
  const names = new Map();
  for (const dir of [packages, path.join(packages, '@expo')]) {
    for (const id of fs.readdirSync(dir)) {
      const file = path.join(dir, id, 'package.json');
      if (!fs.existsSync(file)) continue;
      const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
      const name = pkg.harmony?.upstream || pkg.harmony?.alias || pkg.name;
      assert(!names.has(name), 'Duplicate identity ' + name);
      names.set(name, path.relative(root, path.dirname(file)).split(path.sep).join('/'));
    }
  }
  function add(name, info) {
    assert(names.has(name), 'Unknown package ' + name);
    assert(!rows.has(name), 'Two targets for ' + name);
    rows.set(name, info);
  }
  for (const [info, group] of targets) for (const name of group.split(' ')) add(name, info);
  const extra = rows.size;
  let probes = 0;
  for (const id of fs.readdirSync(source)) {
    const meta = path.join(source, id, 'meta.ts');
    if (!fs.existsSync(meta)) continue;
    const name = fs.readFileSync(meta, 'utf8').match(/packageName["']?:\s*['"]([^'"]+)/)[1];
    if (native.has(id)) {
      probes++;
      add(name, '[原生服务探针](./src/' + id + '/cases)');
    } else {
      const cases = JSON.parse(
        fs.readFileSync(path.join(source, id, 'api.config.json'), 'utf8')
      ).cases;
      assert(
        cases.some((r) => r.entry === name || r.entry.startsWith(name + '/')),
        'No public route for ' + name
      );
      add(
        name,
        '[公开 API 目录](./src/' +
          id +
          '/api.config.json) · ' +
          cases.length +
          ' 条 · [功能用例](./src/' +
          id +
          '/cases)'
      );
    }
  }
  assert.equal(probes, native.size);
  assert.deepEqual(
    [...names.keys()].filter((k) => !rows.has(k)),
    [],
    'Unclassified packages need a device route or an explicit verification target'
  );
  const doc = [
    '# SDK 57 工作区验证范围',
    '',
    '共 ' +
      names.size +
      ' 个包。示例中有 ' +
      (names.size - extra - probes) +
      ' 个公开 API 目录和 ' +
      probes +
      ' 个原生服务探针入口。另有 ' +
      extra +
      ' 个包通过其他入口或环境检查。',
    '',
    '这张表描述验证位置，不能用来判定适配或测试通过。目录包含平台专属接口及需要配置、授权或手工操作的场景。真机结果单列在[验收记录](../../tools/harmony/docs/DEVICE.md)。',
    '',
    '| 原始导入名 | 验证位置或条件 |',
    '| --- | --- |',
    ...[...names.keys()]
      .sort()
      .map((name) => '| [`' + name + '`](' + names.get(name) + ') | ' + rows.get(name) + ' |'),
    '',
  ].join('\n');
  const output = path.join(root, 'SDK_SCOPE.md');
  if (check)
    assert.equal(fs.readFileSync(output, 'utf8'), doc, 'Run api:generate to update SDK_SCOPE.md');
  else fs.writeFileSync(output, doc);
  console.log({
    workspace: names.size,
    catalogs: names.size - extra - probes,
    native: probes,
    other: extra,
  });
}
exports.scope = scope;
if (require.main === module) scope(process.argv.includes('--check'));
