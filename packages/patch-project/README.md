# @expo-rnoh/patch-project

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/patch-project)

支持基于补丁的持续原生生成（Patch-based CNG）的 Expo 配置插件与命令行工具的 HarmonyOS 适配版（配对上游 `patch-project@57.0.30`，当前版本 `57.0.30-oh.5`）。在保留上游 Android / iOS 补丁生成与恢复能力的基础上，新增 HarmonyOS 平台支持：可对开发者手工修改后的 `harmony/` 原生工程生成标准 Git 补丁 `cng-patches/harmony.patch`，并在后续预构建或构建阶段自动幂等应用。

## 安装与使用

### 安装

在项目 `package.json` 中通过 npm 别名添加本包：

```json
{
  "devDependencies": {
    "patch-project": "npm:@expo-rnoh/patch-project@57.0.30-oh.5"
  }
}
```

然后执行 `npm install` 或 `pnpm install`。

### 注册配置插件

在 `app.json`（或 `app.config.ts`）的 `expo.plugins` 中注册 `patch-project`：

```json
{
  "expo": {
    "plugins": ["patch-project"]
  }
}
```

### 生成与应用 HarmonyOS 补丁

1. 先生成原生工程（例如 `npx expo prebuild -p harmony`），并手工修改 `harmony/AppScope` 或 `harmony/entry/src/main` 中的原生代码或配置。
2. 运行以下命令生成 HarmonyOS 补丁文件：

```sh
npx patch-project --platform harmony
# 或使用简写
npx patch-project -p harmony
```

补丁会输出到 `cng-patches/harmony.patch`（建议提交到 Git）。

3. 此后每次执行 `npx expo prebuild -p harmony`、`npx expo build:harmony` 或 `npx expo run:harmony` 时，`patch-project` 的 HarmonyOS `finalized` Mod 会在宿主原生文件生成及其他插件执行完毕后自动应用 `cng-patches/harmony.patch`。

### 生成 Android / iOS 补丁

针对 `android/` 与 `ios/` 目录的修改，沿用上游命令即可：

```sh
npx patch-project
```

补丁会按模板校验和生成在 `cng-patches/<platform>+<templateChecksum>.patch`，并在 `npx expo prebuild` 时自动应用。

## API / 命令 / 配置对照表

### 命令行参数（`npx patch-project`）

| 参数 / 选项 | 类型 / 取值 | 说明 |
| --- | --- | --- |
| `<dir>` | 路径（可选） | Expo 项目目录，默认当前工作目录（`harmony` 平台模式始终基于当前工作目录） |
| `-p, --platform` | `all` \| `android` \| `ios` \| `harmony` | 目标平台；传入 `harmony`（支持 `--platform=harmony`、`-p harmony`、`--platform harmony`）时走 HarmonyOS 补丁生成流程，默认 `all`（对应上游 Android/iOS） |
| `--clean` | 布尔 | 生成 Android/iOS 补丁后删除对应原生目录（仅适用于 Android/iOS 上游流程） |
| `--template <template>` | 路径 / URL | 指定 Android/iOS prebuild 模板（仅适用于 Android/iOS 上游流程） |
| `-h, --help` | 布尔 | 显示命令行帮助信息 |

### Config Plugin 与选项（`app.plugin.js` / `withPatchPlugin`）

| 导出 / 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| 默认导出（`app.plugin.js`） | — | 同时注册上游 Android/iOS `withPatchPlugin` 与 HarmonyOS `withFinalizedMod`（在 `harmony` 平台所有其他 mods 执行完成后自动调用 `bin/harmony.cjs` 的 `apply`） |
| `patchRoot` | `'cng-patches'` | Android/iOS 补丁文件搜索目录（HarmonyOS 固定读取项目根目录下的 `cng-patches/harmony.patch`） |
| `changedLinesLimit` | `300` | Android/iOS 补丁变更行数告警阈值，超出时通过 `WarningAggregator` 输出提示 |

### HarmonyOS 补丁引擎行为（`bin/harmony.cjs`）

| 函数 | 行为与约束说明 |
| --- | --- |
| `generate(project, build)` | 在项目目录下创建临时基线目录 `.harmony-patch-*`，通过环境变量 `EXPO_HARMONY_PATCH_BASE` 屏蔽递归打补丁，调用 `@expo/cli/harmony` 的 `buildHap(project, ['--prepare-only'], { destination: stage })` 生成干净基线；对比基线与当前 `harmony/` 中 `AppScope` 及 `entry/src/main` 的差异，使用 `git diff --no-index --no-ext-diff --binary` 生成 `cng-patches/harmony.patch`；自动过滤 `rawfile`、`signing`、`oh_modules`、`.hvigor`、`.cxx`、`build`、`local.properties`、符号链接及 `.p12`/`.p7b`/`.cer`/`.keystore`/`.jks`/`.har`/`.hap` 文件，拒绝向符号链接路径写入补丁，结束后自动清理临时目录 |
| `apply(project, host)` | 当 `cng-patches/harmony.patch` 存在且非空、且不处于基线生成过程（`EXPO_HARMONY_PATCH_BASE !== host`）时，在宿主目录运行 `git apply -p2`；执行前先通过 `--check` 验证，若补丁已应用（`--check --reverse` 返回成功）则幂等跳过，发生冲突时抛出 `git apply` 错误 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
