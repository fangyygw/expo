# @expo-rnoh/metro-runtime

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/@expo/metro-runtime) | [官方文档](https://docs.expo.dev/guides/customizing-metro/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `@expo/metro-runtime` 的 HarmonyOS 伴生实现（JS 差异覆盖），在 HarmonyOS（RNOH）环境下修正 Metro 开发服务器地址探测逻辑及伴生 Overlay 下的 RSC 运行时相对导入路径，与官方 `@expo/metro-runtime` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/metro-runtime@57.0.19`，当前伴生包版本 `57.0.19-oh.4`）。本包为纯 JS Overlay 伴生包，不包含原生 HAR 模块。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

> **引入方式说明**：`@expo/metro-runtime` 是带有全局运行时副作用（`sideEffects: true`）的 Metro 基础设施包，不对外提供需要业务代码显式调用的函数 API。
> - 使用 `expo-router` 的项目已自动包含本包，无需单独安装或导入。
> - 未集成 `expo-router` 但需要启用相关 Metro 运行时特性时，按上游方式安装并在入口文件（如 `App.tsx` / `index.js`）引入一次即可，`expo/metro-config` 会自动将该模块前置到 bundle 起始位置执行。

```bash
npx expo install @expo/metro-runtime
```

```ts
import '@expo/metro-runtime';
```

> **权限与配置说明**：本包无需配置 Config Plugin，也无需在 `module.json5` 中声明任何 HarmonyOS 权限。使用 `@expo-rnoh/metro-config` 时，Metro 的 HarmonyOS 解析器会自动应用本伴生包的 Overlay 文件。

## API 对照表

`@expo/metro-runtime` 以副作用初始化为主，对外仅包含默认入口与 `./rsc/runtime` 子路径。本伴生包通过 `overlay/src/getDevServer.harmony.ts` 与 `overlay/src/index.ts` 提供 HarmonyOS 适配。

### 入口与子路径导出

| 入口 / 子路径 | 性质 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `@expo/metro-runtime` | 副作用初始化入口 | ✅ 支持（由 `overlay/src/index.ts` 覆盖）。导入时依次执行：`./location/install`（安装 `window.location` polyfill 并包装全局 `fetch` 以支持相对路径）、`../rsc/runtime`（注册 RSC 分块加载钩子）；在 `__DEV__` 下额外启用 `captureStackForServerLogs()`、`enablePromiseRejectionTracking()` 并挂载 `globalThis.__expo_dev_resetErrors`。 |
| `@expo/metro-runtime/rsc/runtime`（`./rsc/runtime.js`） | 副作用子路径 | ✅ 支持（沿用上游实现）。注册 `globalThis.__webpack_chunk_load__`（委托 `__loadBundleAsync`）与 `globalThis.__webpack_require__`（委托 `__r`，并在非开发原生环境下临时改写 `ErrorUtils.reportFatalError` 以便由 ErrorBoundary 捕获缺失模块错误）。 |

### HarmonyOS Overlay 差异明细

| Overlay 文件 | 对应上游文件 | HarmonyOS 适配原因与真实行为 |
| --- | --- | --- |
| `overlay/src/getDevServer.harmony.ts` | `src/getDevServer.native.ts` | 上游原生端直接委托 `react-native/Libraries/Core/Devtools/getDevServer`。在 RNOH 下，本文件改为读取 `NativeModules.SourceCode` 的 `getConstants?.()?.scriptURL ?? scriptURL`：仅当 `scriptURL` 以 `http://` 或 `https://` 开头且能通过 `new URL(scriptURL)` 解析时，返回 `{ bundleLoadedFromServer: true, fullBundleUrl: scriptURL, url: url.origin + '/' }`；对于打包进 HAP 的本地资源（如 `resource://RAWFILE/index.js`）、缺失 `SourceCode` 或非法 URL，返回 `{ bundleLoadedFromServer: false, fullBundleUrl: '', url: '' }`，避免将离线包误识别为运行中的 Metro 服务。 |
| `overlay/src/index.ts` | `src/index.ts` | 将上游自包名导入 `import '@expo/metro-runtime/rsc/runtime'` 调整为相对路径 `import '../rsc/runtime'`，使 `@expo-rnoh/metro-config` 的 HarmonyOS Overlay 解析器在从伴生目录解析时能够直接回落到上游包内的 `rsc/runtime.js`；其余 `__DEV__` 调试增强逻辑与上游保持一致。 |

### 关键运行时副作用说明

- **`window.location` 与 `fetch` 相对路径**：`./location/install`（上游 `src/location/install.native.ts`）在开发模式下通过 `getDevServer().url` 获取 `origin`，在生产模式下读取 `Constants.expoConfig.extra.router.origin` 或 `generatedOrigin`（除非 `extra.router.origin === false`）。在 HarmonyOS 离线 rawfile 运行且未配置 `extra.router.origin` 时，`getDevServer().url` 返回 `''`，不会安装无效的 `window.location`；`location.reload()` 在非生产环境调用 `DevSettings.reload()`，生产环境调用 `globalThis.expo.reloadAppAsync('')`。
- **开发模式错误与日志增强（`__DEV__`）**：
  - `captureStackForServerLogs()` 拦截 `HMRClient.log`，为 `error` 级日志补充调用栈与 React Owner Stack。
  - `enablePromiseRejectionTracking()` 在存在 `HermesInternal.hasPromise()` 与 `HermesInternal.enablePromiseRejectionTracker` 时捕获未处理 Promise 拒绝并交由 `ExceptionsManager.handleException` 处理（`overlay/src/index.ts` 中保留了上游原始 `TODO` 注释，待上游随 RN 0.82 与 LogBox 清理同步移除）。
  - `globalThis.__expo_dev_resetErrors` 指向 `@expo/log-box/src/LogBox` 的 `clearAllLogs`。

### Permissions

本包为纯 JS Overlay 包，不需要声明任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
