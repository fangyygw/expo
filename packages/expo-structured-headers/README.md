# @expo-rnoh/expo-structured-headers

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-structured-headers)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-structured-headers` 的 HarmonyOS 伴生原生工具实现（纯 ArkTS HAR 库），提供面向 Expo Updates 协议的 [RFC 8941 Structured Field Values](https://httpwg.org/specs/rfc8941.html) 字符串值字典序列化与解析能力，与官方 `expo-structured-headers` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-structured-headers@57.0.1`，当前伴生包版本 `57.0.1-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **纯 ArkTS 原生工具包说明**：本包**不提供任何公开 JS/TS 运行时 API**（`expo-module.config.json` 中 `harmony.modules` 为空数组，仅导出 ArkTS 源码 `ExpoHeaders`）。
>
> 在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。当项目安装 `expo-updates` 等依赖包时，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时自动同步匹配版本的 `@expo-rnoh/expo-structured-headers` 至 `.expo/node_modules/`、维护 `harmony-lock.json` 并通过 autolinking 链接为原生 HAR 依赖。

仅在编写需要序列化或解析 Expo Updates 协议结构化 HTTP 头（如 `expo-signature`、`expo-expect-signature`、`expo-extra-params`）的 HarmonyOS ArkTS 原生模块时，才需要在 `oh-package.json5` 声明依赖 `@expo-rnoh/expo-structured-headers`，并在 `.ets` 中导入：

```ts
import { ExpoHeaders } from '@expo-rnoh/expo-structured-headers';
```

## API 对照表

原生 HAR 入口（`harmony/library/Index.ets`）导出 `ExpoHeaders.ets` 中的 `ExpoHeaders` 工具类。

### ArkTS 原生接口

#### `ExpoHeaders`

面向 Expo Updates 协议的字符串值结构化字段字典编解码类。

| 静态方法 | 签名 | 实现说明 |
| --- | --- | --- |
| `ExpoHeaders.serialize` | `(values: Record<string, string>) => string` | 按键名字典序对 `values` 排序，转义 `\` 与 `"` 为 `\\` 与 `\"`，并输出逗号加空格分隔的 `key="escapedValue"` 字符串。键名须匹配 `/^[a-z*][a-z0-9_.*-]*$/` 且不得为 `'constructor'` 或 `'prototype'`；值须为可见 ASCII 字符（`[\x20-\x7e]`）组成的字符串，否则抛出 `TypeError('Invalid structured string field')`。 |
| `ExpoHeaders.parse` | `(value: string) => Record<string, string>` | 解析形如 `key1="val1", key2="val2"` 的结构化字符串字典为 `Record<string, string>`。输入长度上限为 `8192` 字符；成员名自动 `trim()` 且校验唯一性与合法性；引号内仅支持 `\\` 与 `\"` 转义并要求所有字符码点位于 `32..126` 之间；成员之间以可选空白与单个 `,` 分隔且不允许尾随逗号。 |

#### 解析与序列化异常对照

| 异常类型与消息 | 触发场景 |
| --- | --- |
| `TypeError('Invalid structured string field')` | `serialize` 遇到非法键名（不符合正则或为 `'constructor'` / `'prototype'`）、非字符串值或包含 `[\x20-\x7e]` 之外的字符。 |
| `Error('Oversized structured field')` | `parse` 输入字符串长度超过 `8192`。 |
| `Error('Expected a quoted structured string')` | `parse` 成员中缺少 `="` 起始标记。 |
| `Error('Invalid or duplicate dictionary member')` | `parse` 成员名不符合键名规则、为保留名 `'constructor'` / `'prototype'` 或在同一字典中重复出现。 |
| `Error('Bad escape sequence')` | `parse` 引号内反斜杠后既非 `\` 也非 `"`。 |
| `Error('Invalid character in structured field')` | `parse` 引号内出现码点小于 `32` 或大于 `126` 的字符。 |
| `Error('Unterminated string')` | `parse` 到达字符串末尾仍未遇到闭合引号 `"`。 |
| `Error('Invalid dictionary separator')` | `parse` 成员后存在非 `,` 分隔符，或存在尾随逗号。 |

### 范围与上游差异说明

- 上游 Android 侧集成了较完整的 RFC 8941 Java 实现（覆盖 List、Inner List、Integer、Decimal、Boolean、Token、Byte Sequence、Parameters 等），iOS 侧提供了部分解析器。
- HarmonyOS 伴生包专注服务于 `@expo-rnoh/expo-updates` 协议，实现了**字符串值字典（String-valued Dictionary）**的严格序列化与解析子集（含防原型污染键名过滤、长度上限 8192 校验与严格转义检查），不包含数值、布尔、字节序列、列表或成员参数（`;param=...`）等通用 RFC 8941 类型。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（`harmony/library/src/main/module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
