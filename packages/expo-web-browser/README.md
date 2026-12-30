# @expo-rnoh/expo-web-browser

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-web-browser) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/webbrowser/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-web-browser` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `UIAbilityContext.openLink`、`AppState` 与深度链接监听提供系统浏览器打开与认证会话（AuthSession）能力，与官方 `expo-web-browser` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-web-browser@57.0.3`，当前伴生包版本 `57.0.3-oh.3`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-web-browser
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as WebBrowser from 'expo-web-browser';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。若使用 `openAuthSessionAsync()` 接收 OAuth / 登录回调，请在 `app.json` 中配置 `expo.scheme`（并在宿主应用 `entry/src/main/module.json5` 的主 Ability `skills.uris` 中配置对应回调 Scheme），以确保系统浏览器可将重定向链接回传至应用。

## API 对照表

原生层注册模块 `WebBrowserModule`（原生模块名 `ExpoWebBrowser`）；JS 差异层位于 `overlay/src/WebBrowser.ts` 与 `overlay/src/HarmonyAuthSession.ts`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `openBrowserAsync` | `(url: string, browserParams?: WebBrowserOpenOptions) => Promise<WebBrowserResult>` | 支持（部分选项忽略）。原生校验 `url` 必须以 `http://` 或 `https://` 开头（不区分大小写，否则抛出 `ERR_INVALID_URL`），随后调用 `UIAbilityContext.openLink(url)` 拉起系统浏览器并立即返回 `{ type: 'opened' }`（`WebBrowserResultType.OPENED`）。`browserParams` 中的样式/窗口参数（如 `toolbarColor`、`controlsColor`、`presentationStyle`、`readerMode`、`browserPackage` 等）在 HarmonyOS 上不生效。 |
| `openAuthSessionAsync` | `(url: string, redirectUrl?: string \| null, options?: AuthSessionOpenOptions) => Promise<WebBrowserAuthSessionResult>` | 支持（系统浏览器 + 深度链接方案）。通过 `openHarmonyAuthSession` 实现：同一时刻仅允许一个认证会话（重复调用抛 `Error`）；在调用 `openBrowserAsync` 前同时监听 `ExpoLinking` 原生 `onURLReceived` 事件与 React Native `Linking` 的 `url` 事件，按 `redirectUrl` 前缀与边界规则（精确匹配、锚点 `#`、查询参数 `?`/`&` 后缀）匹配回调，命中即返回 `{ type: 'success', url }`；若用户离开应用后返回前台，在宽限期（设置 `redirectUrl` 时为 `500ms`，否则 `0ms`）内未收到回调链接则以 `{ type: 'dismiss' }` 结束。`options` 中的 `preferEphemeralSession`、`preferUniversalLinks` 及界面样式参数在 HarmonyOS 上不生效。 |
| `dismissAuthSession` | `() => void` | 部分支持。由于前台应用无法关闭外部系统浏览器进程，HarmonyOS 侧仅立即结束当前等待中的 `openAuthSessionAsync` Promise（使其 resolve `{ type: 'dismiss' }`）并清理事件监听；无进行中会话时为空操作。 |
| `dismissBrowser` | `() => Promise<{ type: WebBrowserResultType.DISMISS }>` | 不支持（仅 iOS 平台 API）。HarmonyOS 原生模块未实现该方法，调用 `ExponentWebBrowser.dismissBrowser?.()` 返回 `undefined`，无法关闭外部浏览器。 |
| `maybeCompleteAuthSession` | `(options?: WebBrowserCompleteAuthSessionOptions) => WebBrowserCompleteAuthSessionResult` | 不支持（仅 Web 平台 API）。HarmonyOS 原生模块未实现该方法，固定返回 `{ type: 'failed', message: 'Not supported on this platform' }`。 |
| `getCustomTabsSupportingBrowsersAsync` | `() => Promise<WebBrowserCustomTabsResults>` | 不支持（仅 Android Chrome Custom Tabs API）。HarmonyOS 原生模块未注册该方法，调用时抛出 `UnavailabilityError('WebBrowser', 'getCustomTabsSupportingBrowsersAsync')`。 |
| `warmUpAsync` | `(browserPackage?: string) => Promise<WebBrowserWarmUpResult>` | 不支持（仅 Android Chrome Custom Tabs API）。HarmonyOS 原生模块未注册该方法，调用时抛出 `UnavailabilityError('WebBrowser', 'warmUpAsync')`。 |
| `mayInitWithUrlAsync` | `(url: string, browserPackage?: string) => Promise<WebBrowserMayInitWithUrlResult>` | 不支持（仅 Android Chrome Custom Tabs API）。HarmonyOS 原生模块未注册该方法，调用时抛出 `UnavailabilityError('WebBrowser', 'mayInitWithUrlAsync')`。 |
| `coolDownAsync` | `(browserPackage?: string) => Promise<WebBrowserCoolDownResult>` | 不支持（仅 Android Chrome Custom Tabs API）。HarmonyOS 原生模块未注册该方法，调用时抛出 `UnavailabilityError('WebBrowser', 'coolDownAsync')`。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `WebBrowserResultType` | `CANCEL = 'cancel'`, `DISMISS = 'dismiss'`, `OPENED = 'opened'`, `LOCKED = 'locked'` | 完整导出。HarmonyOS 上 `openBrowserAsync` 返回 `OPENED`，`openAuthSessionAsync` 取消/返回前台或调用 `dismissAuthSession` 时返回 `DISMISS`。 |
| `WebBrowserPresentationStyle` | `FULL_SCREEN`, `PAGE_SHEET`, `FORM_SHEET`, `CURRENT_CONTEXT`, `OVER_FULL_SCREEN`, `OVER_CURRENT_CONTEXT`, `POPOVER`, `AUTOMATIC` | 完整导出，仅 iOS 生效。 |
| `WebBrowserOpenOptions` | 浏览器外观、Custom Tabs 与 Web 弹窗选项字典 | HarmonyOS 上 `openBrowserAsync` 接受该参数但原生侧忽略其具体配置。 |
| `AuthSessionOpenOptions` | `WebBrowserOpenOptions & { preferEphemeralSession?: boolean; preferUniversalLinks?: boolean }` | HarmonyOS 上 `preferEphemeralSession`、`preferUniversalLinks` 及样式选项均不生效。 |
| `WebBrowserResult` | `{ type: WebBrowserResultType }` | 浏览器打开或关闭结果。 |
| `WebBrowserRedirectResult` | `{ type: 'success'; url: string }` | 认证会话成功捕获回调深度链接时的返回结果。 |
| `WebBrowserAuthSessionResult` | `WebBrowserRedirectResult \| WebBrowserResult` | `openAuthSessionAsync` 返回值联合类型。 |
| `WebBrowserCustomTabsResults` | `{ defaultBrowserPackage?: string; preferredBrowserPackage?: string; browserPackages: string[]; servicePackages: string[] }` | 仅 Android 使用的类型。 |
| `ServiceActionResult` / `WebBrowserWarmUpResult` / `WebBrowserMayInitWithUrlResult` / `WebBrowserCoolDownResult` | `{ servicePackage?: string }` | 仅 Android Custom Tabs 生命周期方法使用的返回类型。 |
| `WebBrowserCompleteAuthSessionOptions` / `WebBrowserCompleteAuthSessionResult` | `{ skipRedirectCheck?: boolean }` / `{ type: 'success' \| 'failed'; message: string }` | 仅 Web `maybeCompleteAuthSession` 使用的参数与返回类型。 |
| `WebBrowserWindowFeatures` | `Record<string, number \| boolean \| string>` | 仅 Web 弹窗使用的窗口特性类型。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_INVALID_URL` | 调用 `openBrowserAsync` 或 `openAuthSessionAsync` 时传入的 `url` 不是以 `http://` 或 `https://` 开头。 |
| `UnavailabilityError` | 在 HarmonyOS 上调用 Android 专属 Custom Tabs 方法（`getCustomTabsSupportingBrowsersAsync`、`warmUpAsync`、`mayInitWithUrlAsync`、`coolDownAsync`）。 |
| `Error` | 前一个 `openAuthSessionAsync` 尚未结束时并发再次调用（错误信息：`'WebBrowser is already open, only one can be open at a time'`）。 |

### Permissions

本包无需在 `module.json5` 中声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
