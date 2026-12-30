# @expo-rnoh/expo

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/expo/)

Expo SDK 57 HarmonyOS 适配的核心入口包（配对上游 `expo@57.0.34`，当前版本 `57.0.34-oh.18`）。本包整合了 Expo 核心 JS 运行时、HarmonyOS 原生宿主与网络能力 HAR（`ExpoAbility`、`ExpoRoot`、`DevMenuOverlay`、`FetchModule`）、93 个官方业务模块的鸿蒙伴生包归档与依赖校验清单，并通过 npm 别名自动拉取全部适配后的 CLI、配置与构建工具链包。

## 安装与使用

### 创建新项目

使用配套脚手架自动创建包含 Android、iOS、Web 与 HarmonyOS 支持的 SDK 57 项目：

```sh
npx create-expo-oh@latest my-app
cd my-app
npm run harmony
```

使用 pnpm 时可运行 `pnpm dlx create-expo-oh@latest my-app`。

### 已有 SDK 57 项目接入

在已有官方 Expo SDK 57 项目中，只需将 `package.json` 中的 `expo` 替换为本入口包别名即可接入 HarmonyOS，无需手工逐个替换其他业务模块，也无需修改既有业务导入路径：

```json
{
  "dependencies": {
    "expo": "npm:@expo-rnoh/expo@57.0.34-oh.18"
  }
}
```

随后按原有包管理器重新安装依赖并运行：

```sh
npm install
npx expo run:harmony
```

### 内置伴生包与工具链说明

- **内置 93 个伴生包归档与依赖校验清单**：发布包内置全部 93 个官方业务模块的鸿蒙伴生归档（`harmony/companions/`）、兼容索引清单（`harmony/catalog.json`）及版本表（`bundledNativeModules.json`）。执行 `npx expo install`、`npx expo start`、`npx expo prebuild -p harmony`、`npx expo build:harmony` 或 `npx expo run:harmony` 时，CLI 会自动校验版本与 SHA-512 完整性，按需将伴生实现同步至 `.expo/node_modules`，生成类型声明 `.expo/types/expo-harmony*.d.ts` 并维护 `harmony-lock.json`。
- **自动引入适配工具链**：安装 `@expo-rnoh/expo` 后，会通过 npm 别名自动引入 `@expo/cli`、`@expo/config`、`@expo/config-plugins`、`@expo/config-types`、`@expo/metro-config`、`@expo/prebuild-config`、`babel-preset-expo` 与 `expo-modules-autolinking` 的 HarmonyOS 适配版，业务项目无需单独手工安装。
- **内置命令行入口**：提供 `expo`（`bin/cli`）、`expo-modules-autolinking`（`bin/autolinking`）与 `fingerprint`（`bin/fingerprint`）。

## API / 导出与 HarmonyOS 行为对照表

### 主入口导出（`expo`）

| API / 导出 | 类型 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `registerRootComponent` | 函数 | 将根组件注册到 `AppRegistry`（`main`）；在 HarmonyOS（`Platform.OS === 'harmony'`）下自动外包 `HarmonyRoot`，组件挂载后若检测到 `ExpoUpdates` 原生模块则自动调用 `markLaunchSuccessful()` |
| `EventEmitter` | 类 | 转导出自 `expo-modules-core`，支持在 JS 与 HarmonyOS 原生模块间派发与监听事件 |
| `NativeModule` | 类 | 转导出自 `expo-modules-core`，原生模块基类 |
| `SharedObject` | 类 | 转导出自 `expo-modules-core`，跨 JS 与 HarmonyOS ArkTS/C++ 的共享对象基类 |
| `SharedRef` | 类 | 转导出自 `expo-modules-core`，带引用语义的共享对象基类 |
| `requireNativeModule` | 函数 | 按名称加载已注册的 HarmonyOS 原生模块，不存在时抛出异常 |
| `requireOptionalNativeModule` | 函数 | 按名称加载可选原生模块，未注册时返回 `null` |
| `requireNativeView` | 函数 | 按模块名（及可选视图名）加载原生视图组件（映射自 `requireNativeViewManager`） |
| `registerWebModule` | 函数 | 注册纯 JS / Web 实现的模块类 |
| `reloadAppAsync` | 函数 | 触发应用重新加载 |
| `installOnUIRuntime` | 函数 | 将 Expo 运行时桥接安装到 Worklets UI 运行时 |
| `useEvent` | Hook | 订阅 `EventEmitter` / 原生模块 / `SharedObject` 指定事件并将最新负载作为 React 状态返回 |
| `useEventListener` | Hook | 订阅指定事件并执行回调，在组件卸载时自动取消订阅 |
| `createPermissionHook` | 函数 | 封装 `get` / `request` 权限方法为标准 React 权限 Hook |
| `PermissionStatus` | 枚举 | 权限状态枚举（同时导出 `PermissionExpiration`、`PermissionResponse`、`PermissionHookOptions` 类型） |
| `isRunningInExpoGo` | 函数 | 检测当前是否运行于 Expo Go；HarmonyOS 独立或开发客户端构建中返回 `false` |
| `getExpoGoProjectConfig` | 函数 | 获取 Expo Go 清单配置；HarmonyOS 构建中返回 `null` |
| `disableErrorHandling` | 函数 | 关闭 Expo 默认的全局错误包装处理 |

### 子路径导出

| 导入路径 | 主要导出 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `expo/fetch` | `fetch`、`FetchResponse`、`FetchError`、`FetchRequestInit`、`FetchRequestLike` | 基于 HarmonyOS 原生 `ExpoFetchModule` 实现的流式 Fetch API；响应 `Blob` 在 HarmonyOS 下采用纯 JS `createHarmonyBlob` 实现（支持 `arrayBuffer`、`bytes`、`text`、`slice`、`stream`、`close`） |
| `expo/dom` | `IS_DOM`、`useDOMImperativeHandle`、`DOMProps`、`DOMImperativeFactory` | 支持 `"use dom"` DOM 组件桥接；HarmonyOS 生产构建下自动从 `resource://rawfile/www.bundle` 加载资源（启用热更新时优先从更新本地目录加载） |
| `expo/dom/global` | `addGlobalDomEventListener` | 监听全局 DOM 桥接消息，返回取消订阅函数 |
| `expo/devtools` | `useDevToolsPluginClient`、`getDevToolsPluginClientAsync`、`DevToolsPluginClient`、`setEnableLogging`、`unstable_getConnectionInfo`、`unstable_WebSocketBackingStore` | 转导出 `@expo/devtools`，支持开发期插件双向消息通信 |
| `expo/config`、`expo/config/paths` | `@expo/config` 与 `@expo/config/paths` 全部导出 | 自动解析至 `@expo-rnoh/config` |
| `expo/config-plugins` | `@expo/config-plugins` 全部导出（含 `withHarmony*`） | 自动解析至 `@expo-rnoh/config-plugins` |
| `expo/metro-config` | `@expo/metro-config` 全部导出 | 自动解析至 `@expo-rnoh/metro-config` |
| `expo/fingerprint` | `@expo/fingerprint` 全部导出 | 项目指纹计算 |
| `expo/local-build-cache-provider` | `@expo/local-build-cache-provider` 全部导出 | 本地构建缓存提供器（亦供 `build:harmony --build-cache` 复用） |
| `expo/AppEntry` | 入口脚本 | 默认调用 `registerRootComponent(App)` |

### HarmonyOS 原生运行时与平台特性

原生库位于 `harmony/`（OHPM 包名 `@expo-rnoh/expo`，模块配置 `expo-module.config.json` 声明 `modules: ["FetchModule"]`、`sources: ["ExpoRoot"]`、`permissions: ["ohos.permission.INTERNET"]`）：

| 原生组件 / 机制 | 文件位置 | 功能说明 |
| --- | --- | --- |
| `ExpoAbility` | `harmony/library/src/main/ets/ExpoRoot.ets` | 继承自 `@rnoh/react-native-openharmony` 的 `RNAbility`，在 `onCreate` 与 `onNewWant` 中自动调用 `dispatchExpoWant` 与 `dispatchExpoURL` 分发深度链接和系统 Want |
| `ExpoRoot` | `harmony/library/src/main/ets/ExpoRoot.ets` | ArkUI 根视图组件，封装 CAPI 模式 `RNApp`（`appKey: 'main'`、组件 `ExpoSurface`）、启动屏淡出动画与开发菜单挂载 |
| `DevMenuOverlay` | `harmony/library/src/main/ets/DevMenuOverlay.ets` | 提供可拖拽吸附的悬浮工具按钮（`Tools`，持久化位置与开关）及开发菜单面板（Reload、Go home、自定义项、Performance Monitor、Element Inspector、Open DevTools、RN Dev Menu、复制服务地址及版本信息） |
| `FetchModule` | `harmony/library/src/main/ets/FetchModule.ets` | 注册原生模块 `ExpoFetchModule`（含 `NativeRequest` 与 `NativeResponse`），基于 `@kit.NetworkKit` 的 `http.requestInStream` 实现流式收发、重定向控制（`follow` / `error` / `manual`）、请求取消、自定义 HTTP 方法（API 23+）与网络观测事件 |
| `PackageProvider` | `harmony/library/src/main/cpp/PackageProvider.cpp` | C++ 层向 RNOH 注册 `ExpoPackage` |
| WinterCG 运行时适配 | `src/winter/runtime.native.ts` | 注入 `TextDecoder`、`TextDecoderStream`、`TextEncoderStream`、`URL`、`URLSearchParams`、`DOMException`、`structuredClone` 等全局对象；HarmonyOS 下保留 React Native 默认 `globalThis.fetch`（需要原生流式 Fetch 时显式导入 `expo/fetch`），并在 ICU 格式化异常时自动为 `Date.prototype.toLocale*` 提供回退实现 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
