# @expo-rnoh/expo-modules-test-core

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-modules-test-core) | [官方文档](https://docs.expo.dev/modules/overview/)

Expo 原生模块测试工具核心包的 HarmonyOS 适配版（配对上游 `expo-modules-test-core@57.0.7`，当前版本 `57.0.7-oh.3`）。本包保留上游的 Android/iOS 原生单元测试辅助能力、Kotlin Gradle 配置插件及 JS/TS Mock 生成命令行工具，同时新增 `harmony.cjs` 为 HarmonyOS 真机测试提供 `hilog` 环形日志收集、断言解析与完整性校验能力。

## 安装与使用

### 安装

本包作为 `@expo-rnoh/expo-test-runner` 的依赖自动引入，也可在模块测试工程中作为开发依赖单独安装：

```json
{
  "devDependencies": {
    "expo-modules-test-core": "npm:@expo-rnoh/expo-modules-test-core@57.0.7-oh.3"
  }
}
```

### 在 Node.js 中使用 HarmonyOS 测试日志与报告校验

```js
const {
  validateReport,
  createRunCollector,
  parseRun,
} = require('expo-modules-test-core/harmony.cjs');

const collect = createRunCollector('session-001');
const mergedLog = collect(pid, hilogChunk);
const result = parseRun(mergedLog, 'session-001');
if (result) {
  console.log('通过断言数量:', result.rows.length);
}
```

### 生成模块测试 Mock

在模块或项目目录下调用内置 CLI（`bin/cli.js`）：

```sh
npx expo-modules-test-core generate-js-mocks
npx expo-modules-test-core generate-ts-mocks
npx expo-modules-test-core get-mocks-structure
```

## API / 命令 / 配置对照表

### HarmonyOS 测试校验接口（`expo-modules-test-core/harmony.cjs`）

| 函数 | 签名 | 说明 |
| --- | --- | --- |
| `validateReport` | `(report, expected: number) => number` | 使用 `node:assert/strict` 校验测试报告 `report`（包含 `rows` 及可选的 `inventory`、`ui`、`modules`）：断言 `expected` 为正整数、`rows.length === expected`、每条记录含有效 `module` 与 `id`、无重复 `module/id` 且 `status === 'PASS'`；若存在 `inventory` 校验 `missing` 与 `unloaded` 为空且 `declared === found`；若存在 `ui` 校验 `ui.homeCount === report.modules`；返回通过用例总数 |
| `createRunCollector` | `(session: string) => (pid: number, text: string) => string` | 面向 HarmonyOS `hilog` 环形缓冲区创建会话级日志收集器（要求 `session` 非空且不含空白字符）。仅保留 `EXPO_CHECK`、`EXPO_CHECK_BEGIN`、`EXPO_CHECK_END`、`EXPO_EXPORT_TOTAL`、`EXPO_EXPORT_IMPORT`、`EXPO_EXPORT_MISSING` 标记行；进程 `pid` 变化或出现新 `EXPO_CHECK_BEGIN` 边界时自动重置缓存；若日志回绕导致与上次末行断开，抛出 `Lost verification log continuity` 防止漏检 |
| `parseRun` | `(log: string, session: string) => { session: string; rows: Array<{ module: string; id: string; status: string }> } \| null` | 从合并后的日志中截取最后一次 `EXPO_CHECK_BEGIN <session> <expected>` 至 `EXPO_CHECK_END <count>` 区间，断言计数一致并解析所有 `EXPO_CHECK (PASS\|FAIL\|BLOCKED) <module> / <id>` 断言行，随后调用 `validateReport` 校验；起止标记尚未齐全时返回 `null` |

### 命令行子命令（`expo-modules-test-core`）

| 命令 | 说明 |
| --- | --- |
| `expo-modules-test-core generate-js-mocks` | 借助 `expo-type-information` 扫描当前工作目录下的所有 Expo 模块并生成 JavaScript Mock 文件 |
| `expo-modules-test-core generate-ts-mocks` | 扫描当前工作目录下的所有 Expo 模块并生成 TypeScript Mock 文件 |
| `expo-modules-test-core get-mocks-structure` | 扫描当前工作目录下的所有 Expo 模块并以格式化 JSON 输出其结构信息 |

### Config Plugin（`app.plugin.js`）

| 导出 | 作用平台 | 说明 |
| --- | --- | --- |
| 默认导出（`withUnimodulesTestCore`） | Android | 通过 `withProjectBuildGradle` 向 Android Groovy `build.gradle` 注入 Kotlin Gradle 插件依赖与 `kotlinVersion`；HarmonyOS 工程构建无需此插件 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
