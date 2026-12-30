# @expo-rnoh/expo-doctor

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-doctor) | [官方文档](https://docs.expo.dev/more/expo-cli/#expo-doctor)

`@expo-rnoh/expo-doctor` 是 Expo SDK 57 HarmonyOS 适配的项目健康诊断工具，用于在鸿蒙与跨平台 Expo 工程中检查 HarmonyOS SDK、宿主机工具链、核心包别名以及与 SDK 57 兼容的依赖版本（配对上游 `expo-doctor@1.20.6`，当前版本 `1.20.6-oh.5`）。

## 安装与使用

### 直接运行（推荐）

在 Expo 项目根目录执行：

```sh
npx @expo-rnoh/expo-doctor@latest
```

### 作为项目开发依赖通过 npm 别名安装

若希望在项目中直接使用 `npx expo-doctor`：

```json
{
  "devDependencies": {
    "expo-doctor": "npm:@expo-rnoh/expo-doctor@1.20.6-oh.5"
  }
}
```

随后运行：

```sh
# 在鸿蒙项目中会自动进入 HarmonyOS 诊断模式
npx expo-doctor

# 显式指定目标项目目录进行 HarmonyOS 诊断
npx expo-doctor --harmony ./my-app

# 强制运行上游完整项目健康检查（不自动切换鸿蒙模式）
npx expo-doctor --upstream --verbose
```

> **自动模式识别规则**：当传入 `--harmony` 时，或未传入 `--upstream` / `-h` / `--help` 且当前工作目录存在 `harmony/` 目录或 `package.json` 声明了 `@react-native-oh/react-native-harmony` 依赖时，CLI 会自动执行 HarmonyOS 诊断流程（`bin/harmony.cjs`）。在上游模式下，若项目中的 `expo` 为 `@expo-rnoh/expo`（`harmony.alias === 'expo'`），依赖检查也会自动读取本地 `expo/bundledNativeModules.json` 而跳过远端 Expo API 请求。
>
> 运行上游完整诊断需要 Node.js `>= 20.19.4`。

## API / 命令 / 配置对照表

### 命令行选项

| 选项 / 参数 | 适用模式 | 说明 |
| --- | --- | --- |
| `[path]` | 通用 | 待检查的项目根目录，默认当前工作目录 |
| `--harmony` | 鸿蒙模式 | 强制启用 HarmonyOS 环境与依赖诊断（在鸿蒙项目中默认自动触发） |
| `--upstream` | 上游模式 | 跳过鸿蒙项目自动识别，强制运行原版 `expo-doctor` 全部检查项 |
| `--verbose` | 上游模式 | 打印所有检查项结果（含通过项；配合 `EXPO_DEBUG=1` 显示耗时） |
| `-v, --version` | 上游模式 | 输出当前 `expo-doctor` 版本号 |
| `-h, --help` | 通用 | 输出命令行帮助信息；传入 `--harmony --help` 输出鸿蒙模式用法 |

### HarmonyOS 诊断检查项

HarmonyOS 诊断模式基于 `@expo-rnoh/expo-env-info` 采集宿主机与项目信息，并执行以下检查：

| 检查类别 | 检查内容 | 失败提示 / 修复建议 |
| --- | --- | --- |
| HarmonyOS SDK | 校验 `DEVECO_SDK_HOME`（依次回退 `HOS_SDK_HOME` 与 macOS 默认 DevEco SDK 路径）目录是否存在 | 提示设置 `DEVECO_SDK_HOME` 指向已安装的 HarmonyOS SDK |
| 宿主机工具链 | 校验 `hdc`、`hvigorw`、`ohpm`、`java` 是否可在 `PATH` 中正常执行 | 提示将缺失命令加入系统 `PATH` |
| 核心包与别名 | 校验 `expo`（须为 `57.x.x-oh.x` 鸿蒙别名）、`expo-modules-core`（支持上游 `57.x.x` 或 `57.x.x-oh.x` 鸿蒙别名）、`react-native` 与 `@react-native-oh/react-native-harmony`（须为 `0.86.x`） | 提示缺失包或版本/别名不匹配 |
| 依赖版本对齐 | 当项目 `expo` 为 `@expo-rnoh/expo` 时，复用 `@expo/cli` 的 `getVersionedDependenciesAsync`（与 `expo install --check` 同源逻辑，兼容 `file:` 离线 SDK 与排除项）校验所有已安装依赖版本 | 列出不匹配包并提示运行 `expo install --fix` 对齐依赖 |

### 环境变量

| 环境变量 | 适用模式 | 说明 |
| --- | --- | --- |
| `DEVECO_SDK_HOME` | 鸿蒙模式 | HarmonyOS SDK 根目录路径（优先级高于 `HOS_SDK_HOME`） |
| `HOS_SDK_HOME` | 鸿蒙模式 | HarmonyOS SDK 备用环境变量 |
| `EXPO_DOCTOR_SKIP_DEPENDENCY_VERSION_CHECK` | 上游模式 | 设为真值时跳过已安装依赖与 SDK 版本的兼容性检查 |
| `EXPO_DOCTOR_ENABLE_DIRECTORY_CHECK` | 上游模式 | 控制是否启用 React Native Directory 兼容性检查 |
| `EXPO_DOCTOR_WARN_ON_NETWORK_ERRORS` | 上游模式 | 设为真值时，联网检查失败仅输出警告而不导致整体退出码非零 |
| `EXPO_DEBUG` | 上游模式 | 开启 `expo:*` 调试日志并输出每项检查耗时 |
| `CI` | 上游模式 | 非交互式 CI 模式（禁用终端 spinner） |
| `EAS_BUILD_PLATFORM` | 上游模式 | 指定 EAS Build 目标平台（`android` \| `ios`） |

### 编程式导出（HarmonyOS 诊断模块）

除 CLI 外，`@expo-rnoh/expo-doctor/bin/harmony.cjs` 导出以下函数供脚本复用：

| 导出函数 | 签名 | 说明 |
| --- | --- | --- |
| `diagnose` | `(info) => string[]` | 对 `expo-env-info` `inspect()` 返回的环境信息执行 SDK、工具链与核心包规则校验，返回错误列表 |
| `diagnoseProject` | `(projectRoot?: string) => Promise<string[]>` | 对指定项目执行完整 HarmonyOS 诊断（含依赖版本对齐校验），返回错误列表 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
