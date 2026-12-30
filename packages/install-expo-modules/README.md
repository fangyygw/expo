# @expo-rnoh/install-expo-modules

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/install-expo-modules) | [官方文档](https://docs.expo.dev/bare/installing-expo-modules/)

为已有 React Native / RNOH（`@react-native-oh/react-native-harmony`）原生工程快速接入 Expo Modules 与 Expo SDK 57 的命令行迁移工具（配对上游 `install-expo-modules@0.16.1`，当前版本 `0.16.1-oh.12`）。本包完整保留上游针对 Android 和 iOS 原生工程的接入能力，并新增面向 HarmonyOS RNOH 工程的自动识别、依赖别名注入、脚本配置与 Metro 配置生成流程。

## 安装与使用

### HarmonyOS（RNOH）已有项目接入

在已安装 `react-native` 与 `@react-native-oh/react-native-harmony` 的项目根目录执行：

```sh
# 自动检测 RNOH 工程并启用 HarmonyOS 接入流程
npx @expo-rnoh/install-expo-modules

# 或显式传入 --harmony
npx @expo-rnoh/install-expo-modules --harmony

# 使用 pnpm
pnpm dlx @expo-rnoh/install-expo-modules --harmony
```

若项目已通过 `@expo-rnoh/expo` 的依赖别名安装了 `install-expo-modules`（`npm:@expo-rnoh/install-expo-modules@>=0.16.1-oh.12 <0.16.1`），可直接执行 `npx install-expo-modules` 或 `pnpm exec install-expo-modules`。

常用参数示例：

```sh
# 仅预览计算后的 package.json，不修改磁盘文件、不执行安装
npx @expo-rnoh/install-expo-modules --harmony --dry-run

# 写入配置文件后跳过自动依赖安装
npx @expo-rnoh/install-expo-modules --harmony --no-install

# 使用本地离线 SDK 发行包目录（按 manifest.json 校验归档 SHA-256）
npx @expo-rnoh/install-expo-modules --harmony --sdk-dir /path/to/harmony-release
```

完成接入后，请先在 `app.json` 中配置 `expo.harmony.bundleName`，再进行鸿蒙工程预构建、构建或安装其他 Expo 模块：

```sh
# 准备或构建鸿蒙工程
npx expo build:harmony --prepare-only
pnpm run prebuild:harmony
pnpm run harmony

# 按需安装其他 Expo 模块（自动匹配鸿蒙伴生包）
npx expo install expo-device
```

### Android / iOS 原生项目接入（上游模式）

在不含 `@react-native-oh/react-native-harmony` 的纯 Android / iOS React Native 项目中运行，或在混合项目中显式传入 `--upstream` 时，会进入原版上游接入流程：

```sh
npx @expo-rnoh/install-expo-modules --upstream [project-directory] [--sdk-version <version>] [--non-interactive]
```

## API / 命令 / 配置对照表

### 入口路由规则

入口脚本 `bin/install-expo-modules.js` 根据参数与当前目录 `package.json` 自动选择执行模式：

| 触发条件 | 执行脚本 | 适用场景 |
| --- | --- | --- |
| 传入 `--harmony` | `bin/harmony.cjs` | 强制启用 HarmonyOS RNOH 接入流程 |
| 未传入 `--upstream`、`--help`、`-h`，且当前目录 `package.json` 的 `dependencies` 包含 `@react-native-oh/react-native-harmony` | `bin/harmony.cjs` | RNOH 工程默认自动走 HarmonyOS 接入流程 |
| 传入 `--upstream`、`--help`、`-h`，或当前目录不含 `@react-native-oh/react-native-harmony` | `build/index.js` | 上游 Android / iOS 原生工程接入流程 |

### HarmonyOS 模式命令行参数与环境变量

命令行用法：`install-expo-modules --harmony [--sdk-dir <directory>] [--dry-run] [--no-install]`

| 参数 / 环境变量 | 类型 | 说明 |
| --- | --- | --- |
| `--harmony` | 布尔选项 | 显式启用 HarmonyOS RNOH 接入模式 |
| `--sdk-dir <directory>` | 路径选项 | 指定本地离线 SDK 发行包目录；读取 `<directory>/manifest.json`，校验归档路径边界与 SHA-256 哈希，并写入相对路径 `file:` 依赖与 `pnpm.overrides`；优先级高于 `EXPO_HARMONY_SDK_DIR` |
| `EXPO_HARMONY_SDK_DIR` | 环境变量 | 未传 `--sdk-dir` 时的默认本地离线 SDK 目录 |
| `--dry-run` | 布尔选项 | 仅向标准输出打印计算后的 `package.json` JSON，不修改文件、不执行安装 |
| `--no-install` | 布尔选项 | 完成 `package.json` 和 `metro.config.js` 写入后跳过 `pnpm install --ignore-scripts` |
| `--help` | 布尔选项 | 打印 HarmonyOS 模式用法说明 |

### HarmonyOS 模式自动执行的工程变更

| 变更项 | 具体行为 |
| --- | --- |
| 前置依赖校验 | 检查当前目录 `package.json` 的 `dependencies` 是否同时包含 `react-native` 与 `@react-native-oh/react-native-harmony`，缺失时中止；若 `package.json` 为符号链接则拒绝覆盖 |
| 自动备份 | 修改 `package.json` 前，若根目录尚不存在 `package.json.before-expo-harmony`，自动备份原文件（保留既有备份不覆盖） |
| 核心依赖注入 | 从内置 `bin/sdk-aliases.json`（或 `--sdk-dir` 下的 `manifest.json`）写入 11 个核心依赖至 `dependencies`：`expo`、`expo-modules-core`、`expo-constants`、`@expo/dom-webview`、`expo-font`、`expo-server`、`@expo/cli`、`@expo/config`、`@expo/metro-config`、`expo-modules-autolinking`、`babel-preset-expo`，并更新 `dependencies` 中已存在的其他 SDK 别名包 |
| `pnpm.overrides` 同步 | 在线模式为所有 `npm:` 别名写入 `pnpm.overrides`；本地 `--sdk-dir` 模式为 `manifest.json` 中的全部归档条目写入 `pnpm.overrides` |
| 鸿蒙脚本补充 | 若 `package.json` 中尚未定义对应脚本，则补充 `prebuild:harmony`（`expo prebuild --platform harmony`）、`build:harmony`（`expo build:harmony`）与 `harmony`（`expo run:harmony`） |
| 旧版模板迁移 | 当映射包含 `@expo/cli` 且不再包含 `harmony-tools` 时，仅清理 `dependencies`、`devDependencies` 与 `pnpm.overrides` 中旧模板写入的 `harmony-tools`（匹配 `npm:@expo-rnoh/harmony-tools@...` 或 `file:...expo-rnoh-harmony-tools-*.tgz`），并将 `scripts['build:harmony']` 中的 `expo-rnoh build` / `expo-rnoh build --dev-client` 迁移为 `expo build:harmony` / `expo build:harmony --dev-client`，不改动其他手写脚本与依赖 |
| Metro 配置生成 | 若项目根目录不存在 `metro.config.{js,cjs,mjs,ts}` 且 `package.json` 未定义 `metro` 字段，则复制内置 `bin/metro.config.js`（基于 `expo/metro-config` 的 `getDefaultConfig`，并将 `harmony/` 目录加入 `resolver.blockList`，避免 Metro 扫描 DevEco Studio 生成的副本依赖树） |
| 依赖安装 | 默认执行 `pnpm install --ignore-scripts`（传入 `--no-install` 可跳过） |

### 上游模式命令行参数与行为（Android / iOS）

| 参数 / 行为 | 说明 |
| --- | --- |
| `[project-directory]` | 目标 React Native 工程目录（默认当前工作目录，自动向上查找 `package.json` 并识别 `android/` 与 `ios/`） |
| `-s, --sdk-version <version>` | 指定要安装的 Expo SDK 版本；须命中内置 `ExpoVersionMappings` 映射表，否则抛出 `Unsupported sdkVersion` 错误；未指定时按项目 `react-native` 版本自动推导 |
| `--non-interactive` | 禁用交互式确认提示，自动确认 AGP / iOS Deployment Target 升级以及 Expo CLI 集成 |
| `-V, --version` / `-h, --help` | 输出工具版本号 / 帮助信息 |
| 原生工程改造 | 自动修改 Android（`MainApplication`、`MainActivity`、`settings.gradle`、`build.gradle` 及 AGP 版本）和 iOS（`AppDelegate`、`Podfile`、Deployment Target、Swift 5.0）文件；启用 Expo CLI 集成后同步更新虚拟入口 `.expo/.virtual-metro-entry`、Gradle/Xcode 打包脚本、Babel/Metro 配置与 `.gitignore`；安装 `expo`（及 `babel-preset-expo`），macOS 下自动运行 `pod install` |

### Node API（`bin/harmony.cjs`）

| 导出函数 | 签名 | 说明 |
| --- | --- | --- |
| `configure` | `configure(project, sdk)` | 读取 `project` 目录下的 `package.json`，按在线别名表或本地 `sdk` 目录计算并返回接入后的 `package.json` 对象（不写入磁盘） |
| `main` | `main(args)` | 执行 HarmonyOS 模式完整 CLI 流程 |

### 注意事项与限制

- HarmonyOS 模式默认调用 `pnpm install --ignore-scripts` 安装依赖；若环境未安装 `pnpm` 或希望使用其他包管理器，请传入 `--no-install` 后手动安装。
- 上游 `--upstream` 模式的 `ExpoVersionMappings` 映射表沿用上游维护范围（`43.0.0` ~ `56.0.0`），传入未在映射表中的 `--sdk-version` 会抛出 `Unsupported sdkVersion` 错误；接入 HarmonyOS SDK 57 请使用默认的 HarmonyOS 模式（`--harmony`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
