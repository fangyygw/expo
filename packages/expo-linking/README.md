# @expo-rnoh/expo-linking

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-linking) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/linking/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-linking` 的 HarmonyOS 伴生实现（ArkTS 原生模块与 JS 平台差异适配层），基于 HarmonyOS `@kit.AbilityKit`（`Want`、`bundleManager`）与 RNOH `LinkingManager` 提供深度链接接收、URL 构造与解析、外部应用跳转及系统应用设置打开能力，与官方 `expo-linking` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-linking@57.0.14`，当前伴生包版本 `57.0.14-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-linking
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Linking from 'expo-linking';

const url = Linking.createURL('details/42', { queryParams: { tab: 'info' } });
```

### HarmonyOS 深度链接与 `querySchemes` 配置

本包不包含独立 Config Plugin，也无需额外系统权限，但在 HarmonyOS 上收发深度链接需关注以下配置：

1. **配置应用自定义 Scheme（入站深链）**：在 `app.json` 中设置 `expo.scheme`（或 `expo.harmony.scheme`），并在 `harmony/entry/src/main/module.json5` 入口 Ability 的 `skills` 中声明对应的 `uris`（使用 `expo prebuild -p harmony` 时将根据配置生成）：

```json5
// harmony/entry/src/main/module.json5
{
  "module": {
    "querySchemes": ["mailto", "sms"], // 如需调用 canOpenURL 探测外部应用 Scheme，必须在此声明
    "abilities": [
      {
        "name": "EntryAbility",
        "skills": [
          {
            "actions": ["ohos.want.action.viewData"],
            "entities": ["entity.system.browsable"],
            "uris": [{ "scheme": "myapp" }]
          }
        ]
      }
    ]
  }
}
```

2. **探测外部 Scheme（`canOpenURL`）**：HarmonyOS 通过 `bundleManager.canOpenLink()` 检查外部应用是否可处理目标链接时，要求调用方在 `module.json5` 的 `module.querySchemes` 中显式声明待查询的 Scheme（例如 `mailto`、其他第三方应用的自定义 Scheme）；未声明时在调试模式下会抛出包含 `querySchemes` 提示信息的异常。对于**本应用自身**在 `skills.uris` 中声明的 Scheme，本包原生侧会自动通过 `bundleManager.getBundleInfoForSelfSync` 匹配，无需重复写入 `querySchemes`。

## API 对照表

原生层注册 `ExpoLinking` 模块（`LinkingModule`），监听 `OnWant`、`OnURL` 及事件订阅生命周期，通过 `onURLReceived` 事件通道派发深链变更（并缓存首次订阅前到达的链接以防漏收）；JS 差异层位于 `overlay/src/ExpoLinking.ts`、`overlay/src/Linking.ts`、`overlay/src/RNLinking.harmony.ts`、`overlay/src/Schemes.ts` 与 `overlay/src/createURL.ts`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `openURL` | `(url: string) => Promise<true>` | 支持。校验非空字符串后委托 RNOH `Linking.openURL()`：`tel:` 经 `@ohos.telephony.call.makeCall` 拨号，`http:` / `https:` 以 `ohos.want.action.viewData` + `entity.system.browsable` 拉起浏览器，`sms:` 拉起系统短信应用 `com.ohos.mms`，其余 Scheme 调用 `uiAbilityContext.startAbility({ uri })`。适配层在原生 `startAbility` 成功后统一解析返回 `true`（对齐上游语义）。 |
| `canOpenURL` | `(url: string) => Promise<boolean>` | 支持。先调用原生 `ExpoLinking.canOpenOwnURL(url)`，通过 `bundleManager.getBundleInfoForSelfSync` 匹配本应用已启用 Ability 的 `skills.uris`（校验 `scheme`、`host`、`port`、`path`、`pathStartWith`、`pathRegex`），命中立即返回 `true`；否则委托 RNOH `Linking.canOpenURL(url)`（`tel`、`sms` 返回 `true`，其余走 `bundleManager.canOpenLink()`）。若因未配置 `module.json5` 的 `querySchemes` 触发调试期提示错误则原样抛出，其余格式错误或不可打开场景返回 `false`。 |
| `openSettings` | `() => Promise<void>` | 支持。委托 RNOH `Linking.openSettings()`，通过 `startAbility` 拉起系统设置应用（`com.huawei.hmos.settings` / `application_info_entry`）并定位到当前应用的详情设置页。 |
| `sendIntent` | `(action: string, extras?: SendIntentExtras[]) => Promise<void>` | **Android 专属**。HarmonyOS 上调用将抛出 `UnavailabilityError('Linking', 'sendIntent')`。 |
| `getInitialURL` | `() => Promise<string \| null>` | 支持。异步返回 `ExpoLinking.getLinkingURL()` 缓存的启动或最近一次入站链接；若无链接或已清空则返回 `null`。 |
| `getLinkingURL` | `() => string \| null` | 支持。同步读取 `ExpoLinking` 缓存的启动 URI（来自 `ExpoModuleContext.launchUri`、`OnWant` 或 `OnURL`），调用后同时清除待补发标志；无链接时返回 `null`。 |
| `clearInitialURL` | `() => void` | 支持。调用原生 `ExpoLinking.clearInitialURL()` 清空缓存的初始链接与待补发标志；后续调用 `getLinkingURL()` 与 `getInitialURL()` 将返回 `null`，直至收到新的深链。 |
| `parseInitialURLAsync` | `() => Promise<ParsedURL>` | 支持。获取 `getInitialURL()` 并使用 `parse()` 解析；若无初始链接，各字段均返回 `null`。 |
| `addEventListener` | `(type: 'url', handler: URLListener) => EmitterSubscription` | 支持。`type` 仅允许 `'url'`（传入其他值抛 `Error`）。HarmonyOS 适配层仅订阅 `ExpoLinking` 的 `onURLReceived` 事件，避免与 RNOH `RNAbility` 派发的 `DeviceEventEmitter` `'url'` 事件冲突导致重复导航或还原已清空的 URL。 |
| `createURL` | `(path: string, namedParameters?: CreateURLOptions) => string` | 支持。基于 `resolveScheme()`、主机 URI、`queryParams`（自动过滤 `null` / `undefined` 值）与 `isTripleSlashed` 构造深链 URI。 |
| `parse` | `(url: string) => ParsedURL` | 支持。解析 `scheme`、`hostname`、`path` 与 `queryParams`。HarmonyOS 差异层在读取 `URL.searchParams` 时不再重复调用 `decodeURIComponent()`，避免已解码参数包含字面量 `%` 时二次解码或报错。 |
| `collectManifestSchemes` | `() => string[]` | 支持。HarmonyOS 侧优先读取 `Constants.expoConfig?.harmony?.scheme`，未配置时回退至 `Constants.expoConfig?.scheme`（支持字符串或字符串数组）。 |
| `hasConstantsManifest` | `() => boolean` | 支持。检查 `Constants.expoConfig` 是否包含有效配置字段。 |
| `hasCustomScheme` | `() => boolean` | 支持。`Bare` 环境返回 `true`，`Standalone` 环境根据 `collectManifestSchemes()` 是否非空判定，客户端环境返回 `false`。 |
| `resolveScheme` | `(options: { scheme?: string; isSilent?: boolean }) => string` | 支持。根据运行环境、显式传入的 `options.scheme`、`collectManifestSchemes()` 及原生应用 ID 解析最终使用的 URI Scheme。HarmonyOS 上原生应用 ID 读取 `Constants.expoConfig?.harmony?.bundleName`，客户端默认允许 Scheme 为 `['exp', 'exps']`。 |

### Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useLinkingURL` | `() => string \| null` | 支持。初始化状态时同步调用 `ExpoLinking.getLinkingURL`，随后订阅 `ExpoLinking` 的 `onURLReceived` 事件，并在 HarmonyOS 上于订阅建立后再次读取一次 `getLinkingURL()`，防止首次渲染与事件订阅间隙到达的 `Want` 被遗漏。 |
| `useURL` | `() => string \| null` | 支持（`@deprecated`，推荐使用 `useLinkingURL`）。HarmonyOS 侧与 `useLinkingURL` 同样在初始化和订阅后同步读取 `ExpoLinking.getLinkingURL()`，实时响应后续 `url` 事件。 |

### Types

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `QueryParams` | `Record<string, undefined \| string \| string[]>` | URL 查询参数键值表。 |
| `ParsedURL` | `{ scheme: string \| null; hostname: string \| null; path: string \| null; queryParams: QueryParams \| null }` | `parse()` 与 `parseInitialURLAsync()` 的解析结果。 |
| `CreateURLOptions` | `{ scheme?: string; queryParams?: QueryParams; isTripleSlashed?: boolean }` | `createURL()` 的可选配置项。 |
| `EventType` | `{ url: string; nativeEvent?: MessageEvent }` | `url` 事件回调参数对象（HarmonyOS 上原生载荷为 `{ url: string }`）。 |
| `URLListener` | `(event: EventType) => void` | `addEventListener('url', handler)` 监听器类型。 |
| `NativeURLListener` | `(nativeEvent: MessageEvent) => void` | 原生消息事件监听器类型（Web 兼容类型）。 |
| `SendIntentExtras` | `{ key: string; value: string \| number \| boolean }` | Android `sendIntent()` 附加参数类型（HarmonyOS 不适用）。 |

### Permissions

本包无需在 `module.json5` 中声明额外系统权限；若需使用 `canOpenURL()` 查询其他应用的自定义 Scheme，需在应用 `module.json5` 的 `module.querySchemes` 中列出目标 Scheme。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
