# @expo-rnoh/expo-env-info

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-env-info)

`@expo-rnoh/expo-env-info` 是 Expo SDK 57 HarmonyOS 适配的环境信息采集工具，用于收集宿主机系统、HarmonyOS SDK、原生构建工具链及项目核心依赖版本，便于问题排查、Issue 反馈以及为 `@expo-rnoh/expo-doctor` 提供底层环境探测能力（配对上游 `expo-env-info@2.1.0`，当前版本 `2.1.0-oh.5`）。

## 安装与使用

### 直接运行（推荐）

```sh
npx @expo-rnoh/expo-env-info@latest
```

### 作为项目依赖通过 npm 别名安装

```json
{
  "devDependencies": {
    "expo-env-info": "npm:@expo-rnoh/expo-env-info@2.1.0-oh.5"
  }
}
```

随后运行：

```sh
# 在鸿蒙项目中自动输出 HarmonyOS JSON 环境报告
npx expo-env-info

# 显式指定目标项目目录并输出 HarmonyOS 环境信息
npx expo-env-info --harmony ./my-app

# 强制运行上游 envinfo 报告（OS/Node/Xcode/Android Studio/Expo Workflow 等）
npx expo-env-info --upstream
```

> **自动模式识别规则**：当传入 `--harmony` 时，或未传入 `--upstream` / `-h` / `--help` 且当前工作目录存在 `harmony/` 目录或 `package.json` 包含 `@react-native-oh/react-native-harmony` 依赖时，CLI 自动切换至 HarmonyOS 环境探测模式（`bin/harmony.cjs`）并输出结构化 JSON；否则运行原版 `envinfo` 文本诊断输出。

## API / 命令 / 配置对照表

### 命令行选项

| 选项 / 参数 | 适用模式 | 说明 |
| --- | --- | --- |
| `[path]` | 通用 | 目标项目路径，默认当前工作目录 |
| `--harmony` | 鸿蒙模式 | 强制输出 HarmonyOS 环境 JSON 报告（在鸿蒙项目中默认自动触发） |
| `--upstream` | 上游模式 | 跳过鸿蒙项目识别，输出上游 `envinfo` 文本格式环境信息及 `Expo Workflow`（`managed` \| `bare`） |
| `-v, -V, --version` | 上游模式 | 输出当前 `expo-env-info` 版本号 |
| `-h, --help` | 通用 | 输出帮助信息；传入 `--harmony --help` 输出鸿蒙模式用法 |

### HarmonyOS 采集字段（JSON 输出结构）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `host` | `string` | 宿主机操作系统平台（`process.platform`，如 `darwin`、`linux`、`win32`） |
| `arch` | `string` | 宿主机 CPU 架构（`process.arch`，如 `arm64`、`x64`） |
| `node` | `string` | 当前 Node.js 版本（`process.version`） |
| `sdk` | `string \| null` | 检测到的 HarmonyOS SDK 目录路径；按 `DEVECO_SDK_HOME` → `HOS_SDK_HOME` → `/Applications/DevEco-Studio.app/Contents/sdk` 顺序查找，不存在时为 `null` |
| `tools.hdc` | `string \| null` | `hdc -v` 输出的首行版本信息（已去除 ANSI 颜色码），不可用时为 `null` |
| `tools.hvigorw` | `string \| null` | `hvigorw --version` 输出的首行版本信息，不可用时为 `null` |
| `tools.ohpm` | `string \| null` | `ohpm --version` 输出的首行版本信息，不可用时为 `null` |
| `tools.java` | `string \| null` | `java -version` 输出的首行版本信息，不可用时为 `null` |
| `packages['react-native']` | `{ name, version } \| null` | 项目解析到的 `react-native` 包名与版本 |
| `packages['@react-native-oh/react-native-harmony']` | `{ name, version } \| null` | 解析到的 RNOH 鸿蒙运行时包名与版本（兼容读取 `.expo/harmony/resolution.json` 伴生缓存目录） |
| `packages.expo` | `{ name, version } \| null` | 项目解析到的 `expo` 入口包名与版本（如 `@expo-rnoh/expo`） |
| `packages['expo-modules-core']` | `{ name, version } \| null` | 项目解析到的 `expo-modules-core` 包名与版本 |

### 环境变量

| 环境变量 | 说明 |
| --- | --- |
| `DEVECO_SDK_HOME` | 指定 HarmonyOS SDK 根目录（最高优先级，同时透传给工具探测子进程） |
| `HOS_SDK_HOME` | HarmonyOS SDK 备用路径环境变量 |

### 编程式导出（HarmonyOS 探测模块）

`@expo-rnoh/expo-env-info/bin/harmony.cjs` 导出以下函数（供 `@expo-rnoh/expo-doctor` 等工具调用）：

| 导出函数 | 签名 | 说明 |
| --- | --- | --- |
| `inspect` | `(project?: string) => { host, arch, node, sdk, tools, packages }` | 同步采集指定项目的 HarmonyOS SDK、工具链命令与核心包版本信息 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
