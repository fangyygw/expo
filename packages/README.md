# Expo SDK 57 包目录

这里沿用 SDK 57 的原始包路径，包的用途由清单决定。可按[逐包清单](../tools/harmony/COMPANION_PACKAGES.csv)定位源码。

| 用途 | 包数 | 识别与加载 |
| --- | ---: | --- |
| 源码适配 | 22 | 入口、工具链和配套工具带有 `harmony.alias`，在工作区内开发 |
| 复用上游 | 25 | 目录仅用于上游源码对照，应用从 npm 加载官方包 |
| 伴生包 | 93 | 标记为 `harmony.companion: 1`，根据 `harmony.upstream` 和[目录映射](../tools/harmony/companion/modules.json)加载鸿蒙差异 |

官方业务包提供公共 JS、类型、Android 和 iOS 实现。93 个伴生包使用独立的 `@expo-rnoh/*` 包名，与 22 个源码适配包一起加入工作区。25 个仅供对照的上游目录排除在工作区外。应用仍使用官方导入名。伴生包目录内保留的 `android/`、`ios/` 仅供上游源码对照参考，已通过各包 `package.json` 的 `files` 白名单排除，不会打入发布的 npm 包。

## 从哪里改

以 [expo-image](./expo-image/) 为例。

```text
packages/expo-image/
├── package.json
├── index.js
├── index.d.ts
├── expo-module.config.json
├── harmony/
│   └── library/src/main/ets/ImageModule.ets
└── overlay/
    └── src/ExpoImage.harmony.tsx
```

| 目录或字段 | 用途 |
| --- | --- |
| [modules.json](../tools/harmony/companion/modules.json) | 官方导入名与伴生源码目录的映射。例如 `@expo/ui` 对应 [expo-ui/](./expo-ui/) |
| `package.json` | `files` 列出发布内容，`peerDependencies` 声明上游和原生伴生依赖，`devDependencies` 用于本地开发，`publishConfig.access` 为 `public` |
| `package.json` 的 `harmony` | CLI 用 `companion` 识别伴生格式，用 `upstream` 和 `version` 配对官方包，用 `native`、`overlay` 等选择原生实现和 JS 差异 |
| `index.js`、`index.d.ts` | 有公共入口的库转发到官方包。仅供原生关联的库无需额外 JS 入口 |
| `expo-module.config.json` | 仅声明鸿蒙平台的原生模块、视图、权限 |
| `harmony/` | 可由 DevEco 打开的原生工程。ArkTS 在 `library/src/main/ets/`，C++ 在 `library/src/main/cpp/` |
| `overlay/` | 相对于官方模块根目录的差异文件。添加文件需同步更新 `harmony.overlay` |
| `app.plugin.js`、`plugin/src/` | 鸿蒙配置插件、辅助实现或专用 Babel 插件 |
| `harmony.d.ts` | 鸿蒙新增接口的类型声明。CLI 在应用的 `.expo/types/` 组合这些声明 |

[Blur](./expo-blur/) 直接使用官方 JS。[GL](./expo-gl/) 仅替换八个公共 C++ 文件。[SQLite](./expo-sqlite/) 从已安装的官方包读取 SQLite 引擎。Node 工具使用项目私有的解析结果。

## 开发和验证

在仓库根目录执行 `pnpm install` 后，可独立编译和打包一个库。原生库需要 DevEco SDK、`ohpm` 和 `hvigorw`。例如在仓库根目录执行以下命令。

```sh
pnpm --filter @expo-rnoh/expo-sms run harmony:build
cd packages/expo-sms
npm pack
```

`npm pack` 和 `pnpm pack` 会运行本包的 `prepack`，检查并按需构建 release HAR，编译 JS 差异和插件。运行 `pnpm run harmony:clean` 可清理该包的生成物。各包直接声明可发布的版本号，pnpm 按匹配版本链接本地伴生依赖。npm 归档保留源码清单，pnpm 10 打包时会自行移除已执行的 `prepack` 钩子。

在仓库根目录检查示例工程可运行以下命令。

```sh
pnpm et harmony-build-packages --list
pnpm et hbp expo-image
pnpm --filter expo-example run typecheck
pnpm --filter expo-example run api:check
pnpm harmony:test-companions
```

首次构建或全量重编原生模块时执行 `pnpm harmony:companions --rebuild-hars`。已有正确的 release HAR 时运行 `pnpm harmony:companions`。无需重新生成源码目录。所有可维护代码都在当前仓库里，构建时从这里读取。

`harmony/library.har`、`overlay/build/`、`plugin/build/`、`node/` 和 `node_modules/` 是本机产物。它们不提交到 Git。

## 交付

默认输出在 `.expo/harmony-companions/` 的新目录中。也可以指定 `--output <新目录>`。已存在的目标目录会被保留。

- `source/` 是从本目录导出的便携源码副本，可在仓库外运行 `npm install --ignore-scripts` 和 `npm run build`。
- `registry/` 包含 8 个工具包和 1 个 Expo 入口。入口中的 `harmony/companions/` 内置 93 个模块归档，构建时仅解出所需的模块。
- `verification.json` 记录对官方入口和归档的校验。

npm 归档沿用各包 `package.json` 声明的完整 `-oh.N` 版本号，原生 HAR 与其一致。打包不会递增修订号。发布前请核对版本占用、旧工程版本范围、归档摘要和入口清单。

[接入方式和验收记录](../tools/harmony/companion/README.md)
