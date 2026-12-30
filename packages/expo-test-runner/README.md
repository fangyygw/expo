# @expo-rnoh/expo-test-runner

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-test-runner)

`@expo-rnoh/expo-test-runner` 是 Expo SDK 57 HarmonyOS 适配的端到端与真机验证测试运行器，在保留上游 Detox E2E 测试编排能力的基础上，新增 `--harmony` 模式用于驱动 HarmonyOS 真机测试应用启动、采集 `hilog` 结构化校验日志以及校验离线测试报告（配对上游 `expo-test-runner@0.5.1`，当前版本 `0.5.1-oh.4`）。

## 安装与使用

本包作为独立测试工具安装（与 `@expo-rnoh/expo-modules-test-core` 配合使用）：

```json
{
  "devDependencies": {
    "expo-test-runner": "npm:@expo-rnoh/expo-test-runner@0.5.1-oh.4"
  }
}
```

### HarmonyOS 真机测试与报告校验（`--harmony`）

1. **校验离线测试报告**：

```sh
npx expo-test-runner --harmony --report ./results.json --expected 120
```

2. **连接单台 HarmonyOS 真机执行实时日志采集与断言校验**：

```sh
npx expo-test-runner --harmony --bundle com.example.app --session run-001
```

该模式会通过 `hdc` 检查已连接设备数量（须恰好为 1 台），使用 `hdc shell aa start -b <bundle> -a EntryAbility` 启动应用，在 180 秒超时窗口内每 1.5 秒轮询应用 PID 与 `hilog` 日志，使用 `@expo-rnoh/expo-modules-test-core` 校验日志连续性与全部断言结果，成功后以 JSON 输出 `{ session, rows }`。

### 上游 Detox E2E 测试模式（iOS / Android）

未传入 `--harmony` 时，按原版 CLI 读取 `test-runner.config.js` 编排 Detox 测试工程：

```sh
# 创建测试工程
npx expo-test-runner create-project --app my-app --platform android --path ./tmp-e2e

# 创建、构建并运行指定 Detox 测试用例
npx expo-test-runner run-test --test my-test --platform ios --config ./test-runner.config.js
```

## API / 命令 / 配置对照表

### HarmonyOS 模式选项（`expo-test-runner --harmony`）

| 选项 | 必填条件 | 说明 |
| --- | --- | --- |
| `--harmony` | 必填 | 启用 HarmonyOS 测试与报告校验模式（路由至 `bin/harmony.cjs`） |
| `--report <file>` | 离线校验模式必填 | 待校验的 HarmonyOS 测试结果 JSON 文件路径 |
| `--expected <N>` | 与 `--report` 配合必填 | 期望通过的断言总数（正整数）；校验项数、无重复 `module/id`、全量 `PASS` 以及可选的 `inventory` 与 `ui.homeCount` |
| `--bundle <bundleName>` | 真机采集模式必填 | 目标 HarmonyOS 应用包名（须匹配 `/^[a-zA-Z][\w.]+$/`） |
| `--session <id>` | 与 `--bundle` 配合必填 | 本次真机验证会话 ID（不可含空白字符），用于匹配 `hilog` 中的 `EXPO_CHECK_BEGIN <session>` / `EXPO_CHECK` / `EXPO_CHECK_END` 标记 |
| `--help` | 可选 | 打印 HarmonyOS 模式命令行用法 |

> HarmonyOS 校验逻辑复用 `@expo-rnoh/expo-modules-test-core/harmony.cjs` 导出的 `validateReport`、`createRunCollector` 与 `parseRun`；若 `hilog` 环形缓冲区在两次轮询间丢失上下文连续性，会主动报错中止。

### 上游 Detox 模式命令与选项

| 命令 | 选项 | 说明 |
| --- | --- | --- |
| `create-project` | `-a, --app [string]`、`-c, --config <path>`、`--platform <ios \| android \| both>`、`-p, --path <string>` | 根据配置文件（默认 `test-runner.config.js`）中 `applications.<app>` 定义与 `detox` 预设生成 E2E 测试工程 |
| `run-test` | `-t, --test [string]`、`-c, --config <path>`、`--platform <ios \| android \| both>`、`-p, --path <string>` | 查找指定测试用例，依次执行创建工程、Detox 构建与测试；未指定 `--path` 时自动使用临时目录并在运行完成后清理 |

### 配置文件结构（`test-runner.config.js`，上游 Detox 模式）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `applications.<name>.preset` | `'detox'` | 应用模板预设类型 |
| `applications.<name>.detoxConfigFile` | `string` | Detox 配置文件相对路径 |
| `applications.<name>.appEntryPoint` | `string` | 测试应用入口路径 |
| `applications.<name>.additionalFiles` | `string[]` | 需复制到测试工程的附加文件列表 |
| `applications.<name>.android.detoxTestFile` | `string`（可选） | 自定义 Android `DetoxTest.java` 文件路径 |
| `applications.<name>.tests.<testName>.shouldRunBundler` | `boolean` | 运行测试前是否自动启动 Metro Bundler |
| `applications.<name>.tests.<testName>.configurations` | `string[]` | 要依次构建并执行的 Detox 配置名称列表 |

### 编程式导出（HarmonyOS 运行模块）

`@expo-rnoh/expo-test-runner/bin/harmony.cjs` 导出以下函数：

| 导出函数 | 签名 | 说明 |
| --- | --- | --- |
| `main` | `(args: string[]) => Promise<void>` | 以参数数组方式调用 HarmonyOS 离线报告校验或真机 `hdc` / `hilog` 测试采集流程 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
