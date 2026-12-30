# @expo-rnoh/log-box

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/log-box) | [官方文档](https://docs.expo.dev/debugging/runtime-issues/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `@expo/log-box` 的 HarmonyOS 伴生实现（原生 ArkUI / ArkWeb 错误浮层），用于在开发调试阶段展示 Expo LogBox 错误界面并与 Metro 开发服务器交互，与官方 `@expo/log-box` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/log-box@57.0.5`，当前伴生包版本 `57.0.5-oh.6`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装或随 `expo` / `expo-dev-client` 引入官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

### 自动集成方式（Debug 构建）

`@expo/log-box` 属于开发期错误浮层基础设施，**应用业务代码无需手动渲染或引入其原生浮层**。当项目依赖中存在 `@expo/log-box`（例如通过 `expo` 或 `expo-dev-client` 引入）时：

- **Debug 构建（`buildMode !== 'release'`）**：执行 `expo prebuild -p harmony` 或 `expo run:harmony` 时，Expo CLI 会自动将本包的 `harmony/entry/ExpoErrors.ets` 复制到宿主工程的 `entry/src/main/ets/ExpoErrors.ets`，将预构建静态资源 `dist/ExpoLogBox.bundle` 复制到 `entry/src/main/resources/rawfile/ExpoLogBox.bundle`，并在主页面 `entry/src/main/ets/pages/Index.ets` 中自动挂载 `ExpoErrors({ devServerOrigin })`。
- **Release 构建（`buildMode === 'release'`）**：Expo CLI 会自动清理宿主工程中的 `ExpoErrors.ets` 与 `ExpoLogBox.bundle`，不会将错误浮层打入生产包。
- **DevClient 必需依赖**：使用 `expo-dev-client` 构建开发客户端时，`@expo/log-box` 为必需依赖包。

如需单独安装官方包（通常已随 `expo` 间接依赖提供）：

```bash
npx expo install @expo/log-box
```

### JS 工具函数子入口（`@expo/log-box/utils`）

`@expo/log-box` 同时提供了供 Expo CLI 与 HMR 使用的纯 JS 工具子入口，导入方式与上游一致：

```ts
import { parseWebBuildErrors, withoutANSIColorStyles } from '@expo/log-box/utils';
```

> **说明**：上游 `@expo/log-box` 根入口的 `setupLogBox()` 仅在 Web 开发环境生效，在 React Native 原生端（含 HarmonyOS）为透传空操作（no-op）；HarmonyOS 运行时原生错误浮层由 ArkTS 侧 `ExpoLogBoxOverlay` 自动接管。

## API 对照表

本伴生包不注册 Expo JS 原生模块（`expo-module.config.json` 中 `modules: []`），主要提供 HarmonyOS ArkUI 错误浮层组件、WebView 桥接协议与辅助工具函数；上游 JS 层工具接口由 `@expo/log-box/utils` 直接提供。

### JS 工具接口（`@expo/log-box/utils`）

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `parseWebBuildErrors` | `({ error, projectRoot, parseErrorStack }: { error: Error & { type?: unknown }; projectRoot: string; parseErrorStack: (projectRoot: string, stack?: string) => (MetroStackFrame & { collapse?: boolean })[] }) => LogBoxLogDataLegacy` | ✅ 支持（纯 JS，由上游包直接提供）。将 Metro `TransformError`、模块解析错误（含 `originModulePath` / `targetModuleName` / `cause`）或常规堆栈错误规范化为 LogBox 展示数据结构。 |
| `withoutANSIColorStyles` | `(message: any) => any` | ✅ 支持（纯 JS，由上游包直接提供）。移除字符串中的 ANSI 终端颜色控制序列；非字符串输入原样返回。 |

### ArkTS 原生组件与集成行为（`@expo-rnoh/log-box`）

| 导出成员 | 签名 / 类型 | HarmonyOS 真实行为 |
| --- | --- | --- |
| `ExpoLogBoxOverlay` | `@Component struct ExpoLogBoxOverlay { ctx?: RNOHCoreContext; @Prop devServerOrigin: string = ''; }` | ✅ 核心浮层组件。监听 `RNOHCoreContext.devToolsController` 的 `NEW_ERROR` 与 `DISMISS_RNOH_ERROR_DIALOG` 事件（并在挂载时检查 `getLastError()`），维护最多 50 条错误队列并响应 `SAFE_AREA_INSETS_CHANGE` 安全区边距。优先通过全屏 `@CustomDialog` 内的 `@kit.ArkWeb` `Web` 组件加载 `resource://rawfile/ExpoLogBox.bundle/index.html` 呈现 Expo LogBox UI。 |
| `ExpoErrors`（宿主模板） | `@Component struct ExpoErrors { @Prop devServerOrigin: string = ''; }` | ✅ 位于 `harmony/entry/ExpoErrors.ets`，由 Expo CLI 在 Debug 构建自动拷贝至宿主工程，内部包装渲染 `ExpoLogBoxOverlay({ devServerOrigin: this.devServerOrigin })`。 |
| 两级降级兜底机制 | 自动触发 | ✅ 1）若 `RNOHCoreContext` 不可用或缺少 `rawfile/ExpoLogBox.bundle/index.html`，`ExpoLogBoxOverlay` 自动回退渲染 RNOH 原生 `RNOHErrorDialog`；2）若 ArkWeb 主框架加载出错（`onErrorReceive`）、渲染进程退出（`onRenderExited`）或 `loadUrl` 失败，自动切换为内置原生 ArkUI 兜底视图，展示错误信息、堆栈及 `Copy` / `Dismiss`（致命错误 `FatalRNOHError` 时禁用）/ `Reload` 按钮。 |

### ArkWeb 原生动作桥接协议

`ExpoLogBoxOverlay` 通过 `javaScriptOnDocumentStart` 向页面注入 `EXPO_DOM_HOST_OS = 'harmony'`、`EXPO_DEV_SERVER_ORIGIN` 及全屏样式补丁，并通过 `javaScriptProxy` 注册 `ReactNativeWebView`（暴露 `postMessage` 与 `injectedObjectJson`），响应 LogBox Web UI 发起的以下原生动作：

| 动作名（`actionId`） | HarmonyOS 实现 |
| --- | --- |
| `onReload` | 关闭错误浮层并调用 `ctx.devToolsController.reload('ExpoLogBox:Reload')` 重新加载应用。 |
| `onDismiss` / `onMinimize` | 当最新错误不是 `FatalRNOHError` 时关闭错误浮层，并向 WebView 回传 `true`。 |
| `onCopyText` | 使用 `@kit.BasicServicesKit` 的 `pasteboard.getSystemPasteboard().setData()` 将文本写入系统剪贴板。 |
| `fetchTextAsync` | 使用 `@kit.NetworkKit` 的 `http.createHttp()` 代理发起 `http://` / `https://` 请求（如向 Metro 请求符号化堆栈与源码片段），连接超时 5000ms、读取超时 10000ms；当 `POST` / `PUT` 携带请求体且未指定 `Content-Type` 时默认填充 `application/json; charset=utf-8`；拒绝非 HTTP(S) 协议。 |

### ArkTS 辅助函数与类型导出

`Index.ets` 同时导出以下 ArkTS 常量、函数与接口（主要供原生集成与单元测试使用）：

| 导出成员 | 签名 / 说明 |
| --- | --- |
| `EXPO_LOG_BOX_PACKAGE` | `const EXPO_LOG_BOX_PACKAGE: string = '@expo/log-box'` |
| `parseRnohErrorStack` | `(rawStack: string \| RNOHErrorStack \| undefined) => ExpoLogBoxStackFrame[]`：将 RNOH 堆栈对象或文本堆栈解析为标准化帧数组。 |
| `formatRnohErrorMessage` | `(err: RNOHError) => string`：拼接错误消息、建议列表（`Suggestions`）与详情（含 `RNInstanceError` 实例名与 ID）。 |
| `buildExpoLogBoxInjectedJson` | `(errors: RNOHError[], devServerOrigin: string) => string`：序列化 `ExpoLogBoxInjectedObject` JSON 供 `injectedObjectJson()` 注入。 |
| `buildExpoLogBoxDocumentStartScript` | `(devServerOrigin: string) => string`：生成页面启动前注入的环境变量与样式脚本。 |
| `hasExpoLogBoxBundle` | `(hostContext: common.Context \| undefined) => boolean`：检查宿主 `rawfile` 中是否存在非空 `ExpoLogBox.bundle/index.html`。 |
| `mapHttpMethod` | `(method: string) => http.RequestMethod`：将 HTTP 方法字符串映射为 `@kit.NetworkKit` 的 `http.RequestMethod` 枚举（未知方法默认回退 `GET`）。 |
| 导出接口 | `ExpoLogBoxStackFrame`、`ExpoLogBoxNativeLog`、`ExpoLogBoxPropsPayload`、`ExpoLogBoxInitialProps`、`ExpoLogBoxInjectedObject`。 |

### Permissions

本包 `module.json5` 本身不声明任何权限（`requestPermissions: []`）。在开发调试模式下，若需通过 `fetchTextAsync` 访问 Metro 开发服务器进行堆栈符号化，宿主工程需具备 `ohos.permission.INTERNET` 权限（使用 `expo run:harmony` / DevClient 时由 Expo CLI 自动注入）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
