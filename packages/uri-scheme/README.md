# @expo-rnoh/uri-scheme

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/uri-scheme) | [官方文档](https://docs.expo.dev/linking/into-your-app/)

Expo SDK 57 的 URL Scheme 命令行与 Node API 工具（配对上游 `uri-scheme@2.2.1`，当前版本 `2.2.1-oh.3`）。保留 Android、iOS 全部命令和 Node API，新增 HarmonyOS 原生工程、Expo 托管配置以及 HDC 设备拉起支持。

## 安装与使用

### HarmonyOS

使用本地 SDK 创建的项目已安装 `uri-scheme`（或在已接入 `@expo-rnoh/expo` 的项目中运行 `npx expo install uri-scheme` 自动安装别名 `npm:@expo-rnoh/uri-scheme@>=2.2.1-oh.3 <2.2.1`；也可直接运行 `npx @expo-rnoh/uri-scheme`）。请在应用根目录执行以下命令，下面的 `harmonystarter` 需替换为应用实际注册的协议：

```sh
pnpm exec uri-scheme list --harmony
pnpm exec uri-scheme add demo --harmony --dry-run
pnpm exec uri-scheme add demo --harmony
pnpm exec expo prebuild -p harmony
pnpm run harmony
pnpm exec uri-scheme open 'demo://details?from=cli&text=Hello%20Harmony' --harmony
pnpm exec uri-scheme remove demo --harmony
```

变更协议后重新构建并安装 HAP，才能更新设备上的注册。预构建只更新工程文件。使用开发启动器时需在当前应用已能加载对应 JS 页面时验证路由。

- `list`、`add`、`remove` 支持自动识别项目（按 `harmony/entry/src/main/module.json5`、`entry/src/main/module.json5`、`src/main/module.json5`、`module.json5`、`.expo/harmony-host/entry/src/main/module.json5` 及静态 `app.config.json` / `app.json` 依次定位）。混合项目建议显式传入 `--harmony`。使用 `--module-path path/to/module.json5` 选择其他模块（传入时自动启用 `--harmony`），`--ability OtherAbility` 指定目标，默认读取 `module.mainElement`（缺省为 `EntryAbility`）；指定非主 Ability 要求已有原生 `module.json5`。
- 托管项目同步更新静态 Expo 配置、`module.json5` 及 `.expo-rnoh-schemes.json`（采用多文件原子写入并按 AST 精准保留原有 JSON5 注释与格式，遇到无法保留原始结构的修改会中止写入）。单平台项目默认维护 `expo.scheme`。混合项目仅修改 `expo.harmony.scheme`，该字段覆盖全局值。数组可注册多个协议，空数组 `[]` 表示关闭此平台的自动注册。动态配置（`app.config.js` / `app.config.ts` / `app.config.mjs` / `app.config.cjs`）需手工维护再预构建。
- 原生工程直接修改目标 Ability 的入站 `skills`（写入 `actions: ["ohos.want.action.viewData"]`、`entities: ["entity.system.browsable"]`、`uris: [{ scheme }]`）。保留桌面启动、出站 `querySchemes` 和其他 Ability。带 host、路径、校验条件等额外约束的手工规则及 HTTP(S) App Links 需要自行维护，工具不会覆盖这些受限规则。
- `open` 默认由设备系统解析 URI（内部通过 `hdc shell aa start -A ohos.want.action.viewData -e entity.system.browsable -U '<uri>'` 拉起）。使用 `--device <target>` 选择 `hdc list targets` 列出的设备（连接多台设备时必须指定）。使用 `--bundle-name com.example.app --ability EntryAbility`（或 `--package`）显式唤起，便于区分注册匹配和页面路由问题。指定包名不等同于验证系统协议匹配。传入 `--raw` 可保留原始 URI 编码。
- URI 查询参数默认按 URL 查询规则编码（避免重复百分号编码）。文字加号用 `%2B`，文字与号用 `%26`。请用示例数据进行验证。CLI 的启动提示只表示 HDC 接受了请求，需在设备上确认实际页面。

### Android 与 iOS 常规用法

```sh
# 查看帮助
npx uri-scheme --help

# 查看当前项目注册的全部 URI Scheme
npx uri-scheme list

# 在模拟器或设备上打开 URI（必须显式指定平台）
npx uri-scheme open <uri> --ios
npx uri-scheme open <uri> --android

# 添加或移除 URI Scheme
npx uri-scheme add <uri>
npx uri-scheme remove <uri>
```

### Node API 使用示例

```js
const { Harmony } = require('@expo-rnoh/uri-scheme');
const projectRoot = process.cwd();

async function check() {
  console.log(await Harmony.getAsync({ projectRoot }));
  await Harmony.addAsync({ projectRoot, uri: 'demo', dryRun: true });
  await Harmony.openAsync({ uri: 'harmonystarter://details' });
}
check();
```

通过 SDK 的依赖别名安装时使用 `require('uri-scheme')`（Android / iOS 同样可导入 `Android`、`Ios`、`URIScheme`）。自定义原生工程可传入 `modulePath` 和 `ability`，支持 `getConfigPath`、`getProjectIdAsync`、`getAsync`、`addAsync`、`removeAsync` 及 `openAsync`。为保持 `npx` 启动速度，包内不随构建产物分发独立 `.d.ts` 类型声明。

```js
import { Android, Ios, Harmony } from 'uri-scheme';

Ios.openAsync({ uri: 'http://expo.dev/' });
```

## API / 命令 / 配置对照表

### 全局选项

运行 `npx uri-scheme --help`（或 `-h`）可查看完整帮助信息：

| 选项 | 说明 |
| --- | --- |
| `-V, --version` | 输出工具版本号 |
| `-h, --help` | 输出用法说明 |

### 子命令总览与选项对照

#### 通用平台选项（`add` / `remove` / `open` / `list` 均支持）

| 选项 | 适用平台 | 说明 |
| --- | --- | --- |
| `--harmony` | HarmonyOS | 将操作应用于 HarmonyOS 工程或托管配置 |
| `-a, --android` | Android | 将操作应用于 Android 工程 |
| `-i, --ios` | iOS | 将操作应用于 iOS 工程 |
| `--module-path <file>` | HarmonyOS | 指定自定义 HarmonyOS `module.json5` 路径（传入时自动启用 `--harmony`） |
| `--ability <name>` | HarmonyOS | 指定目标 Ability 名称（默认读取 `module.mainElement`，缺省为 `EntryAbility`） |

#### `add [uri-protocol]` — 添加 URI Scheme

示例：`uri-scheme add com.app`、`uri-scheme add myapp --harmony`

| 选项 | 适用平台 | 说明 |
| --- | --- | --- |
| `-n, --name <string>` | iOS | iOS URL Type 名称 |
| `-r, --role <string>` | iOS | iOS 角色：`Editor` 或 `Viewer` |
| `--manifest-path <string>` | Android | 指定自定义 `AndroidManifest.xml` 路径 |
| `--info-path <string>` | iOS | 指定自定义 `Info.plist` 路径 |
| `--dry-run` | 全平台 | 仅预览待修改文件及变更，不实际写入 |

#### `remove [uri-protocol]` — 移除 URI Scheme

示例：`uri-scheme remove com.app`、`uri-scheme remove myapp --harmony`

| 选项 | 适用平台 | 说明 |
| --- | --- | --- |
| `--manifest-path <string>` | Android | 指定自定义 `AndroidManifest.xml` 路径 |
| `--info-path <string>` | iOS | 指定自定义 `Info.plist` 路径 |
| `--dry-run` | 全平台 | 仅预览待修改文件及变更，不实际写入 |

#### `open [uri-protocol]` — 在设备、模拟器或仿真器中打开 URI

> 注意：执行 `open` 时必须显式指定 `--harmony`、`--ios` 或 `--android` 至少一个平台参数。

示例：`uri-scheme open myapp://details --harmony`、`uri-scheme open com.app://oauth --ios`、`uri-scheme open http://expo.dev --android`

| 选项 | 适用平台 | 说明 |
| --- | --- | --- |
| `--device <target>` | HarmonyOS | 指定 `hdc list targets` 列出的目标设备标识 |
| `--bundle-name <id>` | HarmonyOS | 显式指定 HarmonyOS 应用包名（默认由系统按注册协议自动匹配） |
| `--package <string>` | Android / HarmonyOS | Android 包名，或作为 HarmonyOS 显式包名（优先级低于 `--bundle-name`） |
| `--raw` | 全平台 | 直接打开原始 URI，不对查询参数中的特殊字符进行转义编码 |

#### `list` — 列出当前已注册的 URI Scheme 前缀

| 选项 | 适用平台 | 说明 |
| --- | --- | --- |
| `--manifest-path <string>` | Android | 指定自定义 `AndroidManifest.xml` 路径 |
| `--info-path <string>` | iOS | 指定自定义 `Info.plist` 路径 |

### Node API 导出对照表

主入口导出 `Harmony`、`Android`、`Ios`、`URIScheme` 四个命名空间及 `program`（Commander CLI 实例）：

| 模块 / 函数 | 签名 / 关键参数 | 说明 |
| --- | --- | --- |
| `Harmony.isAvailable` | `isAvailable(projectRoot)` | 检测目录是否存在 HarmonyOS `module.json5` 或含 Harmony 配置的静态 Expo 配置 |
| `Harmony.getConfigPath` | `getConfigPath(projectRoot)` | 返回探测到的 `module.json5` 或静态 `app.config.json` / `app.json` 路径 |
| `Harmony.getProjectIdAsync` | `getProjectIdAsync({ projectRoot, modulePath? })` | 优先从 `AppScope/app.json5` 的 `app.bundleName` 读取包名，回退至 `expo.harmony.bundleName` |
| `Harmony.getAsync` | `getAsync({ projectRoot, modulePath?, ability? })` | 读取原生 `module.json5` 指定 Ability 的入站 schemes，或静态 Expo 配置的生效 schemes（不含 `http`/`https`） |
| `Harmony.addAsync` | `addAsync({ projectRoot, uri, modulePath?, ability?, dryRun? })` | 添加协议，托管项目同步更新静态配置、`module.json5` 与 `.expo-rnoh-schemes.json` |
| `Harmony.removeAsync` | `removeAsync({ projectRoot, uri, modulePath?, ability?, dryRun? })` | 移除协议，保留其他 Ability、桌面启动、出站 `querySchemes` 与受限规则 |
| `Harmony.openAsync` | `openAsync({ uri, device?, bundleName?, ability?, escapeUri? })` | 调用 `hdc shell aa start` 在 HarmonyOS 设备上打开 URI（显式传 `ability` 时须提供 `bundleName`） |
| `Harmony.escapeUri` | `escapeUri(uri)` | 对 URI 路径、查询参数与片段进行单次幂等转义，保留协议与分隔符 |
| `Harmony.normalizeScheme` | `normalizeScheme(value)` | 校验并规范化协议名称为小写（不含冒号、主机与路径） |
| `Android.*` | `isAvailable`、`getConfigPath`、`getProjectIdAsync`、`getAsync`、`addAsync`、`removeAsync`、`openAsync`、`escapeUri`、`getAdbOutputAsync` | Android `AndroidManifest.xml` 与 `adb` 对应实现 |
| `Ios.*` | `isAvailable`、`getConfigPath`、`getAsync`、`addAsync`、`removeAsync`、`openAsync`、`escapeUri` | iOS `Info.plist` 与 `xcrun simctl` 对应实现 |
| `URIScheme.*` | `getAvailablePlatforms`、`addAsync`、`removeAsync`、`openAsync`、`listAsync`、`escapeUriParams` | 跨平台聚合调度 API |
| `program` | `Command` | Commander CLI 实例，供命令行封装或脚本调用 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
