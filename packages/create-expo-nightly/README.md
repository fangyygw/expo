# create-expo-nightly-oh

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/create-expo-nightly) | [官方文档](https://docs.expo.dev/get-started/create-a-project/)

Expo SDK 57 HarmonyOS 适配版 React Native Nightly / SDK 快照测试项目创建工具。同时提供 `create-expo-nightly-oh` 与 `create-expo-nightly` 两个命令入口：在 HarmonyOS 模式下基于版本匹配的 SDK 发行快照创建可运行的鸿蒙测试应用；在常规模式下完整保留上游的 `react-native@nightly` 测试应用构建流程（配对上游 `create-expo-nightly@0.5.0`，当前版本 `0.5.0-oh.4`）。

## 安装与使用

### HarmonyOS 快照测试模式

单独拉取上游 `react-native@nightly` 没有与之 ABI 匹配的 RNOH（React Native OpenHarmony）原生运行时，因此 HarmonyOS 模式下需提供一个配套的 HarmonyOS SDK 发行快照目录（目录内包含 `create-expo.cjs`）。

当传入 `--harmony`、`--sdk-dir <目录>` 或设置了环境变量 `EXPO_HARMONY_SDK_DIR` 时，会自动进入 HarmonyOS 模式并委托给 `<sdk-dir>/create-expo.cjs` 执行：

```sh
# 通过 --sdk-dir 指定 HarmonyOS SDK 快照目录，并透传 create-expo 选项
npx create-expo-nightly-oh my-nightly-app --sdk-dir /path/to/harmony-sdk-snapshot --bundle-name com.example.nightly

# 或通过环境变量指定快照目录
EXPO_HARMONY_SDK_DIR=/path/to/harmony-sdk-snapshot npx create-expo-nightly-oh my-nightly-app
```

查看 HarmonyOS 模式帮助：

```sh
npx create-expo-nightly-oh --harmony --help
```

### 上游 React Native Nightly 模式（Android / iOS）

未提供 `--harmony`、`--sdk-dir` 且未设置 `EXPO_HARMONY_SDK_DIR` 时，工具会通过 `bun` 运行上游逻辑，自动拉取 npm 最新 `react-native@nightly` 与 `blank-typescript@canary` 模板、配置 workspace 与传递依赖 `resolutions`、生成 monorepo `metro.config.js`、应用补丁并执行 `prebuild`（需预装 `bun`、`git`、`npm`、`yarn`，macOS 自动安装 Pods 时需 `pod`）：

```sh
npx create-expo-nightly-oh ./workspace --name test-nightlies --app-id dev.expo.testnightlies
```

## 命令与选项对照表

### 模式路由规则（`bin/create-expo-nightly.cjs`）

| 触发条件 | 实际执行入口 | 行为说明 |
| --- | --- | --- |
| 传入 `--harmony`、`--sdk-dir <dir>` 或存在环境变量 `EXPO_HARMONY_SDK_DIR` | `harmony.cjs` → `<sdk-dir>/create-expo.cjs` | 剥离 `--harmony` 与 `--sdk-dir <dir>`，将剩余参数原样透传给快照目录内的 `create-expo.cjs`；若未提供 `--sdk-dir` 且未设置 `EXPO_HARMONY_SDK_DIR` 则抛出错误 |
| 未命中上述条件 | `bun src/index.ts` | 执行完整的上游 `react-native@nightly` 测试工程创建与预构建流程 |

### HarmonyOS 模式选项与环境变量

| 参数 / 环境变量 | 必填 | 说明 |
| --- | --- | --- |
| `<project>` | 是 | 目标项目目录路径（透传至 `create-expo.cjs`） |
| `--sdk-dir <dir>` | 与 `EXPO_HARMONY_SDK_DIR` 二选一 | 指向包含 `create-expo.cjs` 的版本匹配 HarmonyOS SDK 快照目录 |
| `EXPO_HARMONY_SDK_DIR` | 与 `--sdk-dir` 二选一 | 环境变量形式的快照目录路径；未传 `--sdk-dir` 时生效 |
| `--harmony` | 否 | 显式声明进入 HarmonyOS 模式（配合 `EXPO_HARMONY_SDK_DIR` 或 `--help` 使用） |
| `[create-expo options]` | 否 | 其余任意参数（如 `--bundle-name`、`--template`、`--no-install` 等）全部透传给快照中的 `create-expo.cjs` |

### 上游 Nightly 模式选项（`src/index.ts`）

| 参数 / 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `[path]` | `.` | 新建项目的父目录路径 |
| `--name <name>` | `test-nightlies` | 创建的测试应用名称（同时作为子目录名） |
| `--expo-repo <path>` | 自动克隆至 `<projectRoot>/expo` | 指定本地 `expo` 仓库路径以复用工作区源码 |
| `--app-id <name>` | `dev.expo.testnightlies` | Android `applicationId` 与 iOS `bundleIdentifier` |
| `-v, --verbose` | `false` | 输出详细执行日志 |
| `--no-install` | 安装 Pods | 跳过 macOS 上的 CocoaPods 安装步骤 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
