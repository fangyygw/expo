# @expo-rnoh/config

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/config) | [官方文档](https://docs.expo.dev/workflow/configuration/)

Expo SDK 57 HarmonyOS 适配版项目配置加载与修改工具库，用于读取、求值与更新 `app.json`、`app.config.json` 及 `app.config.js` / `app.config.ts` 动态配置，并在平台检测与构建缓存类型中原生支持 `harmony`（配对上游 `@expo/config@57.0.12`，当前版本 `57.0.12-oh.5`）。

## 安装与使用

`@expo-rnoh/config` 是由 `@expo-rnoh/expo` 通过 npm 别名依赖自动引入的 8 个核心工具链包之一。

- **业务应用项目**：只需通过 `npx create-expo-oh@latest my-app` 创建项目，或在现有项目的 `package.json` 中将 `"expo"` 替换为 `@expo-rnoh/expo`，即可自动生效，无需手工单独安装。
- **在应用或脚本中使用**：可通过 Expo 核心入口的子路径直接导入：

```ts
import { getConfig, getPlatformsFromConfig, modifyConfigAsync } from 'expo/config';
import { resolveEntryPoint, getBareExtensions, getMetroServerRoot } from 'expo/config/paths';

const { exp, pkg } = getConfig(process.cwd());
console.log(exp.platforms); // 检测到 RNOH 或伴生索引时自动包含 'harmony'
```

- **独立安装使用**（如在自定义构建脚本或工具包中单独引入）：在 `package.json` 中通过 npm 别名声明，保持原有包名不变：

```json
{
  "dependencies": {
    "@expo/config": "npm:@expo-rnoh/config@57.0.12-oh.5"
  }
}
```

## API / 类型 / 配置对照表

### 核心导出 API

| 导出成员 | 导入路径 | 功能说明 | HarmonyOS 适配说明 |
| --- | --- | --- | --- |
| `getConfig(projectRoot, options?)` | `@expo/config` / `expo/config` | 读取并求值静态配置（`app.config.json`、`app.json`）与动态配置（`app.config.ts` / `.mts` / `.cts` / `.mjs` / `.cjs` / `.js`），注入默认值并执行静态 Config Plugins | 自动通过 `getPlatformsFromConfig` 填充包含 `'harmony'` 的 `exp.platforms`，并完整透传 `exp.harmony` 配置段 |
| `getPlatformsFromConfig(projectRoot, exp)` | `@expo/config` / `expo/config` | 解析配置中显式声明的 `platforms` 或自动探测项目支持的平台 | **HarmonyOS 扩展**：当项目可解析 `@react-native-oh/react-native-harmony/package.json` 或 `expo/harmony/companion-index.cjs` 时自动加入 `'harmony'`；默认过滤白名单（未开启 `experiments.outOfTreePlatforms`）已包含 `'harmony'` |
| `modifyConfigAsync(projectRoot, modifications, readOptions?, writeOptions?)` | `@expo/config` / `expo/config` | 合并并写回静态配置（支持 `writeOptions.dryRun`）；对 `updates` 数组去重合并，对 `plugins` 按名称合并属性 | 与上游行为一致，可直接合并修改 `harmony` 字段与插件列表 |
| `getConfigFilePaths(projectRoot)` | `@expo/config` / `expo/config` | 获取项目的 `staticConfigPath` 与 `dynamicConfigPath` | 与上游一致 |
| `getPackageJson(projectRoot)` | `@expo/config` / `expo/config` | 读取项目根目录 `package.json` | 与上游一致 |
| `getExpoSDKVersion(projectRoot, exp?)` | `@expo/config` / `expo/config` | 从 `exp.sdkVersion` 或已安装的 `expo/package.json` 解析主版本号（如 `57.0.0`） | 兼容 `@expo-rnoh/expo` 的 `57.x.x-oh.x` 版本格式，提取为 `57.0.0` |
| `getNameFromConfig(exp?)` | `@expo/config` / `expo/config` | 提取 `appName` 与 `webName` | 与上游一致 |
| `getWebOutputPath(config?)` | `@expo/config` / `expo/config` | 解析 Web 构建输出目录（默认 `web-build`） | 与上游一致 |
| `getDefaultTarget(projectRoot, exp?)` | `@expo/config` / `expo/config` | 返回 `'managed'` 或 `'bare'` | 沿用上游逻辑，基于 `ios/**/*.xcodeproj` 与 `android/**/*.gradle` 判断 |
| `getProjectConfigDescription(projectRoot)` / `getProjectConfigDescriptionWithPaths(projectRoot, paths)` | `@expo/config` / `expo/config` | 生成用于日志和诊断的配置文件描述字符串 | 与上游一致 |
| `ConfigError` | `@expo/config` / `expo/config` | 配置解析异常类，携带标准 `ConfigErrorCode` | 与上游一致 |

### 子路径导出（`@expo/config/paths` / `expo/config/paths`）

| 导出成员 | 功能说明 | HarmonyOS 行为说明 |
| --- | --- | --- |
| `resolveEntryPoint(projectRoot, { platform?, pkg? })` | 依次按 `package.json#main`、`./index`、`expo/AppEntry` 解析项目入口文件绝对路径 | 传入 `platform: 'harmony'` 时按 `['harmony']` 优先匹配 `.harmony.*` 与通用后缀（注：内部 `nativePlatforms` 列表为 `['ios', 'android']`，仅这两者额外追加 `.native.*` 后缀） |
| `getBareExtensions(platforms, languageOptions?)` | 根据目标平台与语言选项（`isTS`、`isModern`、`isReact`）生成文件扩展名查找顺序 | 支持传入 `['harmony']` 生成 `.harmony.ts` / `.harmony.tsx` / `.harmony.mjs` / `.harmony.js` 等扩展名列表 |
| `getExtensions(platforms, extensions, workflows)` | 组合平台、工作流与文件扩展名 | 与上游一致 |
| `getLanguageExtensionsInOrder(options)` | 按优先级返回 TS/JS/JSX/MJS 后缀顺序 | 与上游一致 |
| `getPlatformExtensions(platform, extensions, customPlatformExtensions)` | 展开 out-of-tree 平台（`tvos`、`macos`）或自定义平台后缀 | 与上游一致 |
| `getMetroServerRoot(projectRoot)` / `getMetroWorkspaceGlobs(monorepoRoot)` | 计算 monorepo 下的 Metro 服务根目录（可通过 `EXPO_NO_METRO_WORKSPACE_ROOT` 关闭）与 workspace globs | 与上游一致 |
| `getPossibleProjectRoot()` / `ensureSlash(inputPath, needsSlash)` | 路径辅助工具函数 | 与上游一致 |

### HarmonyOS 扩展类型定义

| 类型名 | 完整定义 / 扩展字段 | 与上游对比 |
| --- | --- | --- |
| `Platform` | `'android' \| 'ios' \| 'web' \| 'tvos' \| 'macos' \| 'harmony'` | 新增 `'harmony'` 平台字面量 |
| `NativePlatform` | `Exclude<Platform, 'web'>` | 自动包含 `'harmony'` |
| `HarmonyRunOptions` | `{ buildMode: 'debug' \| 'release'; signed: boolean; product?: string; architecture?: string }` | **HarmonyOS 新增**，用于描述鸿蒙构建缓存的构建模式、签名状态、产物名与目标架构 |
| `RunOptions` | `AndroidRunOptions \| IosRunOptions \| HarmonyRunOptions` | 联合类型新增 `HarmonyRunOptions` |
| `ResolveBuildCacheProps` / `UploadBuildCacheProps` / `CalculateFingerprintHashProps` | `platform: 'android' \| 'ios' \| 'harmony'` | `platform` 字段新增 `'harmony'` |
| `ExpoConfig`（再导出自 `@expo/config-types`） | 支持 `platforms` 包含 `'harmony'` 及完整 `harmony` 配置对象（含 `bundleName`、`permissions`、`scheme`、`label`、`icon`、`versionCode`、`compatibleSdkVersion`、`targetSdkVersion`、`backgroundColor`、`userInterfaceStyle`、`widgets`、`backgroundLocation`、`backgroundAudio`、`pushKitEnabled`、`appId`、`clientId`） | 完整支持 HarmonyOS 应用配置类型提示 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
