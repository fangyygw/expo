# @expo-rnoh/expo-constants

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-constants) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/constants/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-constants` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.AbilityKit`、`@kit.ArkUI`、`@kit.BasicServicesKit`、`@kit.ArkWeb` 与 `@kit.ArkTS` 暴露运行时环境常量、状态栏高度、系统字体列表、应用公开配置（`rawfile/app.config`）及 WebView 默认 User-Agent，与官方 `expo-constants` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-constants@57.0.25`，当前伴生包版本 `57.0.25-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-constants
```

代码导入方式与上游 Expo 完全一致：

```ts
import Constants, { ExecutionEnvironment, AppOwnership, UserInterfaceIdiom } from 'expo-constants';
```

> **内嵌 `app.config` 说明**：执行 `expo prebuild -p harmony` 或 `expo run:harmony` 构建 HAP 时，`@expo/cli` 会自动将公开配置写入 `entry/src/main/resources/rawfile/app.config`。`ConstantsModule` 启动时同步读取并解析该文件，以驱动 `Constants.expoConfig`、`Constants.manifest`、`Constants.expoRuntimeVersion` 等属性。

## API 对照表

原生层注册模块 `ExponentConstants`（`ConstantsModule`）。上游 `expo-constants` 在 JS 侧合并原生常量，并在同时安装 `expo-updates` 且存在非空更新清单时优先选用 `ExpoUpdates` 的清单。

### Methods

| API | 签名 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `Constants.getWebViewUserAgentAsync` | `() => Promise<string \| null>` | ✅ 支持。先检查 `canIUse('SystemCapability.Web.Webview.Core')`（不可用时返回 `null`）；首次调用自动执行 `webview.WebviewController.initializeWebEngine()` 初始化 Web 内核，随后返回 `webview.WebviewController.getDefaultUserAgent()`（空串或异常时返回 `null`）。 |

### Constants（默认导出 `Constants` 属性）

| 属性 | 类型 | HarmonyOS 支持与真实行为 |
| --- | --- | --- |
| `Constants.executionEnvironment` | `ExecutionEnvironment` | ✅ 支持。固定返回 `'bare'`（`ExecutionEnvironment.Bare`）。 |
| `Constants.sessionId` | `string` | ✅ 支持。模块初始化时通过 `util.generateRandomUUID(true)` 生成的本次应用进程唯一 UUID。 |
| `Constants.isHeadless` | `boolean` | ✅ 支持。固定返回 `false`。 |
| `Constants.systemVersion` | `number \| undefined` | ✅ 支持。返回 `deviceInfo.sdkApiVersion`（HarmonyOS SDK API 版本号，例如 `21`）。 |
| `Constants.statusBarHeight` | `number` | ✅ 支持。通过主窗口 `getWindowAvoidArea(window.AvoidAreaType.TYPE_SYSTEM).topRect.height` 读取状态栏像素高度，优先使用 `uiContext.px2vp()`（不可用时回退除以 `display.getDefaultDisplaySync().densityPixels`）换算为 `vp`；失败或高度 `<= 0` 时返回 `0`。 |
| `Constants.systemFonts` | `string[]` | ✅ 支持。合并默认字体（`'HarmonyOS Sans'`、`'sans-serif'`、`'serif'`、`'monospace'`）、`font.getUIFontConfig()`（`generic` 字体族、别名及 `fallbackGroups`）与 `uiContext.getFont().getSystemFontList()`，去重并按字典序排序。 |
| `Constants.deviceName` | `string \| undefined` | ✅ 支持。优先通过 `settings.getValueSync(ability, settings.general.DEVICE_NAME, '')` 读取设备名称，不可用时依次回退至 `deviceInfo.marketName`、`deviceInfo.productModel`；均不可得时为 `undefined`。 |
| `Constants.debugMode` | `boolean` | ✅ 支持。通过 `bundleManager.getBundleInfoForSelfSync(GET_BUNDLE_INFO_WITH_APPLICATION)` 读取 `bundleInfo.appInfo.debug`（读取失败时返回 `false`）。 |
| `Constants.platform` | `PlatformManifest \| undefined` | ✅ 支持（HarmonyOS 扩展字段）。返回 `{ harmony: { bundleName, versionName, versionCode, osFullName } }`，分别来自 `bundleManager` 应用包信息与 `deviceInfo.osFullName`；不包含 `ios`、`android` 或 `web` 键。 |
| `Constants.intentUri` | `string \| undefined` | ✅ 支持。当应用通过 URI 唤起且 `appContext.launchUri` 为非空字符串时返回该启动 URI，否则为 `undefined`。 |
| `Constants.expoRuntimeVersion` | `string \| null` | ✅ 支持。若内嵌 `rawfile/app.config` 包含非空字符串 `runtimeVersion` 则导出该值，否则未定义（读取为 `undefined`）。 |
| `Constants.expoConfig` | `(ExpoConfig & { hostUri?: string }) \| null` | ✅ 支持。上游 JS 计算属性：若存在非空 `ExpoUpdates` 现代清单（且非 `isEmbeddedLaunch`）则取 `extra.expoClient`，否则返回从 `rawfile/app.config` 读取的配置对象；未内嵌配置时返回 `null`。 |
| `Constants.manifest` | `EmbeddedManifest \| null` | ✅ 支持（`@deprecated`，推荐使用 `expoConfig`）。上游 JS 计算属性，当生效清单为内嵌 `rawfile/app.config`（非 `manifest2`）时返回该对象，否则为 `null`。 |
| `Constants.manifest2` | `ExpoUpdatesManifest \| null` | ✅ 支持。上游 JS 计算属性，仅当 `ExpoUpdates` 提供包含 `metadata` 字段的现代更新清单时返回该对象，否则为 `null`。 |
| `Constants.expoGoConfig` | `ExpoGoConfig \| null` | ✅ 支持。上游 JS 计算属性：现代清单场景取 `extra.expoGo`，内嵌 `app.config` 场景回退返回该配置对象，无清单时为 `null`。 |
| `Constants.easConfig` | `EASConfig \| null` | ✅ 支持。上游 JS 计算属性：现代清单场景取 `extra.eas`，内嵌 `app.config` 场景回退返回该配置对象，无清单时为 `null`。 |
| `Constants.appOwnership` | `AppOwnership \| null` | ✅ 支持（`@deprecated`，推荐使用 `executionEnvironment`）。Bare 环境下上游 JS 固定回退为 `null`。 |
| `Constants.deviceYearClass` | `number \| null` | ⚠️ 未在 HarmonyOS 原生层导出（`@deprecated`，请改用 `expo-device`），读取返回 `undefined`。 |
| `Constants.expoVersion` | `string \| null` | ⚠️ 未在 HarmonyOS 原生层导出（仅 Expo Go 环境使用），读取返回 `undefined`。 |
| `Constants.experienceUrl` / `Constants.linkingUri` / `Constants.isDetached` | `string` / `string` / `boolean \| undefined` | ⚠️ 历史/Expo Go 相关字段，HarmonyOS 原生层未导出，读取返回 `undefined`。 |

### Enums

| 枚举名称 | 成员 | 说明 |
| --- | --- | --- |
| `ExecutionEnvironment` | `Bare = 'bare'`、`Standalone = 'standalone'`、`StoreClient = 'storeClient'` | 应用 JS Bundle 运行环境枚举。 |
| `AppOwnership` | `Expo = 'expo'` | 已废弃的宿主归属枚举。 |
| `UserInterfaceIdiom` | `Handset = 'handset'`、`Tablet = 'tablet'`、`Desktop = 'desktop'`、`TV = 'tv'`、`Unsupported = 'unsupported'` | 设备界面形态枚举。 |

### Types

上游导出的全部类型声明均与 `expo-constants@57.0.25` 保持一致：`Constants`、`NativeConstants`、`PlatformManifest`、`IOSManifest`、`AndroidManifest`、`WebManifest`、`Manifest`、`ManifestAsset`、`ManifestExtra`、`EASConfig`、`ExpoGoConfig`、`ClientScopingConfig`、`ExpoGoPackagerOpts`。

### Permissions

本包不需要声明任何 HarmonyOS 系统权限（`module.json5` 无 `requestPermissions`）。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
