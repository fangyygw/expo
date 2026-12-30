# @expo-rnoh/dom-webview

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/dom-webview) | [官方文档](https://docs.expo.dev/guides/dom-components/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `@expo/dom-webview` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.ArkWeb`（`Web` 组件与 `webview.WebviewController`）实现面向 Expo DOM Components（`'use dom'`）的原生 WebView 视图与双向 JS 桥接，与官方 `@expo/dom-webview` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/dom-webview@57.0.1`，当前伴生包版本 `57.0.1-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install @expo/dom-webview
```

代码导入方式与上游 Expo 完全一致（也可由 Expo `'use dom'` 编译器自动引用）：

```tsx
import { DomWebView, type DomWebViewRef } from '@expo/dom-webview';
// 或使用别名
import { WebView } from '@expo/dom-webview';
```

本包不包含 Config Plugin；其 HAR 模块与 `expo-module.config.json` 已内置声明 `ohos.permission.INTERNET` 权限，在 `expo prebuild -p harmony` 时会自动合并到应用中。

## API 对照表

原生层注册模块 `DomWebViewModule`（原生模块名 `ExpoDomWebViewModule`）及 ArkUI 视图组件 `DomSurface`（`Web` 组件默认启用 `javaScriptAccess(true)` 与 `domStorageAccess(true)`，并向页面注入 `window.ReactNativeWebView` 代理对象，卸载时自动调用 `deleteJavaScriptRegister('ReactNativeWebView')` 清理）。

### Components

| 组件 | 导出方式 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `DomWebView` | 具名导出与默认导出 | 支持。封装原生视图 `ExpoDomWebViewModule`（ArkUI `DomSurface`），通过 `forwardRef` 暴露 `DomWebViewRef` 命令方法，内部通过 `Image.resolveAssetSource(props.source)` 解析本地/远程资源并将 `injectedJavaScriptObject` 序列化为 JSON 字符串传给原生层。 |
| `WebView` | 具名导出 | `DomWebView` 的直接别名，行为完全一致。 |

### Props (`DomWebViewProps`)

#### HarmonyOS 已生效 Props

| Prop | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `source` | `DomWebViewSource`（`{ uri: string }`） | 支持。初始加载传给 ArkWeb `Web({ src, controller })`；控制器挂载后若 `source.uri` 变更，自动调用 `web.loadUrl(nextUrl)` 导航。 |
| `containerStyle` / `style` | `StyleProp<ViewStyle>` | 支持。分别应用于外层 `<View>` 容器（默认 `flex: 1; overflow: 'hidden'`）与内部原生视图（默认白色背景）。 |
| `injectedJavaScript` | `string` | 支持。在 ArkWeb `onPageEnd` 回调中通过 `web.runJavaScript()` 执行。 |
| `injectedJavaScriptBeforeContentLoaded` | `string` | 支持。在 ArkWeb `onPageBegin` 回调中通过 `web.runJavaScript()` 执行。 |
| `injectedJavaScriptObject` | `object` | 支持。序列化为 JSON 字符串后，页面内可通过 `window.ReactNativeWebView.injectedObjectJson()` 读取（未传入时默认为 `'{}'`）。 |
| `onMessage` | `(event: { nativeEvent: MessageEventData }) => void` | 支持。页面调用 `window.ReactNativeWebView.postMessage(value)` 时触发；`nativeEvent` 包含 `data`、`url`、`title`、`target` 与 `webViewId`（来自 `web.getWebId()`）。 |
| `onRenderProcessGone` | `(event: { nativeEvent: { url: string; title: string; didCrash: boolean } }) => void` | 支持。绑定 ArkWeb `onRenderExited` 回调，当 `renderExitReason === RenderExitReason.ProcessCrashed` 时 `didCrash` 为 `true`。 |
| `mediaPlaybackRequiresUserAction` | `boolean` | 支持（默认 `true`）。映射至 ArkWeb `.mediaPlayGestureAccess()`。 |
| `allowFileAccess` | `boolean` | 支持（默认 `true`）。映射至 ArkWeb `.fileAccess()`。 |
| `showsHorizontalScrollIndicator` | `boolean` | 支持（默认 `true`）。映射至 ArkWeb `.horizontalScrollBarAccess()`。 |
| `showsVerticalScrollIndicator` | `boolean` | 支持（默认 `true`）。映射至 ArkWeb `.verticalScrollBarAccess()`。 |
| `webviewDebuggingEnabled` | `boolean` | 支持。传入布尔值时调用 `webview.WebviewController.setWebDebuggingAccess(enabled)` 切换 WebView 远程调试开关。 |

#### HarmonyOS 未生效 / 平台专属 Props

| Prop | 分类 | HarmonyOS 说明 |
| --- | --- | --- |
| `useExpoModulesBridge`、`allowFileAccessFromFileURLs`、`scrollEnabled`、`nestedScrollEnabled` | 已列入原生属性声明，当前未实现 | 原生 `DomWebViewModule` 已声明接收这些属性，但 `DomSurface` 未绑定额外行为（例如 `useExpoModulesBridge` 暂不会向页面注入 `globalThis.expo.modules` 代理）。 |
| `allowsInlineMediaPlayback`、`allowsPictureInPictureMediaPlayback`、`allowsAirPlayForMediaPlayback`、`hideKeyboardAccessoryView`、`onContentProcessDidTerminate` | iOS 专属 Props | HarmonyOS 忽略。 |
| `bounces`、`decelerationRate`、`pagingEnabled`、`automaticallyAdjustContentInsets`、`automaticallyAdjustsScrollIndicatorInsets`、`contentInset`、`contentInsetAdjustmentBehavior`、`directionalLockEnabled` | iOS 滚动视图 Props | HarmonyOS 忽略。 |
| `originWhitelist`、`allowsFullscreenVideo` | 上游兼容占位 Props | 与上游一致，仅为兼容 `react-native-webview` 类型保留，HarmonyOS 忽略。 |

### Ref Methods (`DomWebViewRef`)

| 方法 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `injectJavaScript` | `(script: string) => void` | 支持。控制器已挂载且 `script` 非空时，调用 `web.runJavaScript(script)` 注入执行脚本。 |
| `reload` | `() => void` | 支持。控制器已挂载时，调用 `web.refresh()` 重新加载当前页面。 |
| `scrollTo` | `(options: { x?: number; y?: number; animated?: boolean }) => void` | 支持。`x`、`y` 限制为非负有限数（默认 `0`）；`animated === true` 时调用 `web.scrollTo(x, y, 250)` 执行 `250ms` 平滑滚动，否则调用 `web.scrollTo(x, y)` 立即滚动。 |

### 原生模块内部方法（`ExpoDomWebViewModule`）

| 方法 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `evalJsForWebViewAsync` | `(webViewId: number, source: string) => Promise<null>` | 支持（供 Expo DOM 运行时按 `webViewId` 跨桥执行脚本）。根据 `onControllerAttached` 时注册的 `'web:' + web.getWebId()` 查找目标 `DomSurface` 实例并执行 `injectJavaScript`；目标不存在时抛出 `ERR_WEB_VIEW`，`source` 为空字符串时直接返回 `null`。 |

### Types

| 类型 | 定义 |
| --- | --- |
| `DomWebViewSource` | `{ uri: string }` |
| `DomWebViewProps` | 继承 `ViewProps`，包含上述全部属性与事件回调定义 |
| `DomWebViewRef` | `{ scrollTo(options): void; injectJavaScript(script: string): void; reload(): void }` |
| `ContentInsetProp` | `{ top?: number; left?: number; bottom?: number; right?: number }`（仅 iOS 生效） |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_WEB_VIEW` | 调用 `ExpoDomWebViewModule.evalJsForWebViewAsync` 时，未找到与 `webViewId` 匹配的已挂载 WebView 实例（消息：`'Missing WebView'`）。 |

### Permissions

| 权限名 | 声明方式与说明 |
| --- | --- |
| `ohos.permission.INTERNET` | 已在本包 `harmony/library/src/main/module.json5` 与 `expo-module.config.json` 中自动声明，用于加载远程网页资源。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
