# @expo-rnoh/expo-json-utils

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-json-utils)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-json-utils` 的 HarmonyOS 伴生原生工具实现，在 ArkTS 原生层提供带严格类型校验的 `JsonDictionary` 访问封装（对应上游 Android `JSONObject` 扩展与 iOS `NSDictionary+EXJSONUtils`），供 `expo-manifests`、`expo-updates` 等原生模块读取更新清单与宿主配置使用，与官方 `expo-json-utils` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-json-utils@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **纯 ArkTS 原生工具包说明**：本包**不提供任何公开 JS/TS 运行时 API**（上游 `expo-json-utils/index.js` 直接导出 `null`，且本包 `expo-module.config.json` 中 `harmony.modules` 为空数组，仅在 `harmony.sources` 中声明 `JsonDictionary`，不向 JS 注册 Expo Native Module）。
>
> 在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本包**；当项目安装了依赖它的包（例如 `expo-manifests`、`expo-updates`）时，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时自动将本伴生包同步至 `.expo/node_modules/`、维护 `harmony-lock.json`，并通过 autolinking 链接为原生 HAR 依赖。

仅在编写 HarmonyOS 原生 ArkTS 模块且需要严格校验 JSON 对象字段时，才需要在 ArkTS 源码中直接导入本包：

```ts
import { JsonDictionary } from '@expo-rnoh/expo-json-utils';

const dict = JsonDictionary.parse('{"id":"abc","runtimeVersion":"1.0.0","enabled":true}');
const id: string = dict.string('id');
const enabled: boolean | null = dict.optionalBoolean('enabled', false);
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

本包 HAR 入口 `harmony/library/Index.ets` 导出 `JsonDictionary.ets` 中的 `JsonDictionary` 类。

### ArkTS 原生接口

#### `JsonDictionary`

对普通 JSON 对象（`Record<string, Object>`）的类型安全只读包装类，所有必填读取方法在类型不匹配时均抛出 `TypeError`。

| 成员 | 签名 | 实现说明 |
| --- | --- | --- |
| `constructor` | `new JsonDictionary(value: Object)` | 校验 `value` 不能为 `null`、基本类型或数组，否则抛出 `TypeError('Expected a JSON dictionary')`。 |
| `JsonDictionary.parse` | `static parse(text: string): JsonDictionary` | 调用 `JSON.parse(text)` 解析 JSON 文本并构造 `JsonDictionary`；非合法 JSON 抛出 `SyntaxError`，根节点非 JSON 对象时抛出 `TypeError('Expected a JSON dictionary')`。 |
| `keys` | `() => string[]` | 返回当前字典顶层所有自有键名数组（`Object.keys`）。 |
| `has` | `(key: string) => boolean` | 判断当前字典是否包含指定顶层键。 |
| `get` | `(key: string) => Object \| undefined` | 当键存在时返回原始属性值，否则返回 `undefined`。 |
| `string` | `(key: string) => string` | 读取必填**非空**字符串；若值不是 `string` 或长度为空（`value.length === 0`），抛出 `TypeError('Invalid string: ' + key)`。 |
| `optionalString` | `(key: string, fallback?: string) => string` | 读取可选字符串（`fallback` 默认为 `''`）。当键不存在、值为 `undefined`/`null` 或为空字符串 `''` 时返回 `fallback`；若存在且非 `string`，抛出 `TypeError('Invalid string: ' + key)`。 |
| `number` | `(key: string) => number` | 读取必填有限数值；若值不是 `number` 或 `!Number.isFinite(value)`（如 `NaN`、`Infinity`），抛出 `TypeError('Invalid number: ' + key)`。 |
| `optionalNumber` | `(key: string, fallback?: number \| null) => number \| null` | 读取可选有限数值（`fallback` 默认为 `null`）。当键不存在或值为 `undefined`/`null` 时返回 `fallback`；否则按 `number(key)` 规则校验。 |
| `boolean` | `(key: string) => boolean` | 读取必填布尔值；若值不是 `boolean`，抛出 `TypeError('Invalid boolean: ' + key)`。 |
| `optionalBoolean` | `(key: string, fallback?: boolean \| null) => boolean \| null` | 读取可选布尔值（`fallback` 默认为 `null`）。当键不存在或值为 `undefined`/`null` 时返回 `fallback`；否则按 `boolean(key)` 规则校验。 |
| `dictionary` | `(key: string) => JsonDictionary` | 读取必填嵌套 JSON 对象并包装为 `JsonDictionary`；若值非普通对象则抛出 `TypeError('Expected a JSON dictionary')`。 |
| `optionalDictionary` | `(key: string) => JsonDictionary \| null` | 读取可选嵌套 JSON 对象；当键不存在或值为 `undefined`/`null` 时返回 `null`，否则按 `dictionary(key)` 包装返回。 |
| `array` | `(key: string) => Object[]` | 读取必填数组；若值非数组（`!Array.isArray(items)`），抛出 `TypeError('Invalid array: ' + key)`。 |
| `optionalArray` | `(key: string) => Object[] \| null` | 读取可选数组；当键不存在或值为 `undefined`/`null` 时返回 `null`，否则按 `array(key)` 校验返回。 |

### Permissions

本包不声明也不依赖任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
