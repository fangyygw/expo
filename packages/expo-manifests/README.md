# @expo-rnoh/expo-manifests

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-manifests) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/manifests/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-manifests` 的 HarmonyOS 伴生实现（纯 ArkTS 原生工具库），基于 `@expo-rnoh/expo-json-utils` 的 `JsonDictionary` 提供 Expo Updates 清单与内置嵌入清单的解析、字段读取及签名清单校验能力，供其他原生模块（如 `@expo-rnoh/expo-updates`）在 ArkTS 侧使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-manifests@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

### 引入方式说明

本包**不注册 JS 运行时原生模块**（`expo-module.config.json` 中 `modules` 为空），上游 `expo-manifests` 在 JavaScript 侧亦**仅导出 TypeScript 类型声明**（无运行时 JS API）。

- **ArkTS 原生模块依赖使用**：在 HarmonyOS 原生模块（HAR / HAP）的 `oh-package.json5` 中依赖 `@expo-rnoh/expo-manifests`（依赖 `@expo-rnoh/expo-json-utils`），然后在 `.ets` 源码中直接导入导出类：

```ts
import {
  Manifest,
  ManifestFactory,
  ExpoUpdatesManifest,
  EmbeddedManifest,
  UpdateManifest,
  ManifestAsset,
} from '@expo-rnoh/expo-manifests';
```

- **TypeScript 业务侧类型引用**：如需在 TS 代码中引用上游清单类型，安装 `expo-manifests` 并使用 `import type`：

```ts
import type { ExpoUpdatesManifest, EmbeddedManifest } from 'expo-manifests';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生 HAR 入口（`harmony/library/Index.ets`）导出 `Manifest.ets` 与 `UpdateManifest.ets` 中的清单解析与校验类。

### ArkTS 原生接口

#### `Manifest`（抽象基类）

对齐上游 Android `Manifest.kt` 与 iOS `Manifest.swift` 的清单访问抽象基类，持有底层 `JsonDictionary`。

| 成员 | 签名 | 说明 |
| --- | --- | --- |
| `Manifest.fromManifestJson` | `(manifestJson: JsonDictionary) => Manifest` | 静态工厂方法。若包含 `releaseId` 字段，抛出 `Error('Legacy manifests are no longer supported')`；包含 `metadata` 字段返回 `ExpoUpdatesManifest`，否则返回 `EmbeddedManifest`。 |
| `getRawJson` | `() => JsonDictionary` | 返回底层原始 `JsonDictionary`。 |
| `toString` | `() => string` | 将 `JsonDictionary` 的全部键值序列化为 JSON 字符串。 |
| `getLegacyID` | `() => string` | 读取顶层必需字符串字段 `id`。 |
| `getRevisionId` | `() => string \| null` | 从客户端配置根对象读取可选字符串 `revisionId`。 |
| `getMetadata` | `() => JsonDictionary \| null` | 读取顶层可选字典 `metadata`。 |
| `isDevelopmentMode` | `() => boolean` | 当 Expo Go 配置根对象存在 `developer` 字段且 `packagerOpts.dev === true` 时返回 `true`。 |
| `isDevelopmentSilentLaunch` | `() => boolean` | 读取 `expoGo.developmentClient.silentLaunch === true`。 |
| `isUsingDeveloperTool` | `() => boolean` | 当 `getDeveloper()` 非空且包含 `tool` 字段时返回 `true`。 |
| `getDebuggerHost` | `() => string \| null` | 读取 Expo Go 配置根对象的 `debuggerHost`。 |
| `getMainModuleName` | `() => string` | 读取 Expo Go 配置根对象的 `mainModuleName`，缺失时默认返回 `'main'`。 |
| `getHostUri` | `() => string \| null` | 读取客户端配置根对象的 `hostUri`。 |
| `isVerified` | `() => boolean` | 读取顶层 `isVerified === true`。 |
| `getName` / `getVersion` | `() => string \| null` | 读取客户端配置根对象的 `name` / `version`。 |
| `getUpdatesInfo` / `getNotificationPreferences` / `getExperiments` | `() => JsonDictionary \| null` | 读取客户端配置根对象的 `updates` / `notification` / `experiments` 字典。 |
| `getPrimaryColor` / `getOrientation` / `getIconUrl` | `() => string \| null` | 读取客户端配置根对象的 `primaryColor` / `orientation` / `iconUrl`。 |
| `getExpoGoUsername` / `getDeveloper` | `() => string \| null` / `() => JsonDictionary \| null` | 读取 Expo Go 配置根对象的 `username` / `developer`。 |
| `getHarmonyConfig` / `getAndroidConfig` / `getIOSConfig` | `() => JsonDictionary \| null` | 读取客户端配置根对象的 `harmony`（HarmonyOS 扩展）、`android`、`ios` 子字典。 |
| `getUserInterfaceStyle` | `() => string \| null` | 按 `harmony` → `android` → `ios` → 客户端配置根对象的优先级读取 `userInterfaceStyle`。 |
| `getBackgroundColor` | `() => string \| null` | 按 `harmony` → `android` → `ios` → 客户端配置根对象的优先级读取 `backgroundColor`。 |
| `supportsRTL` / `forcesRTL` | `() => boolean` | 读取客户端配置根对象 `extra.supportsRTL === true` / `extra.forcesRTL === true`。 |
| `getFacebookAppId` / `getFacebookApplicationName` / `getFacebookAutoInitEnabled` | `() => string \| null` / `() => string \| null` / `() => boolean` | 读取客户端配置根对象的 `facebookAppId` / `facebookDisplayName` / `facebookAutoInitEnabled`。 |
| `getPluginProperties` | `(packageName: string) => JsonDictionary \| null` | 遍历客户端配置根对象的 `plugins` 数组，返回匹配 `[packageName, props]` 的配置对象；若数组项既非字符串又非非空数组则抛出 `TypeError`。 |
| 抽象方法 | `getStableLegacyID()`、`getScopeKey()`、`getEASProjectID()`、`getBundleURL()`、`getExpoGoSDKVersion()`、`getAssets()`、`getExpoGoConfigRootObject()`、`getExpoClientConfigRootObject()`、`getSlug()`、`getAppKey()` | 由 `ExpoUpdatesManifest` 与 `EmbeddedManifest` 分别实现。 |

#### `ExpoUpdatesManifest`（继承 `Manifest`）

表示包含 `metadata` 的标准 Expo Updates 清单。

| 成员 | 签名 | 说明 |
| --- | --- | --- |
| `getID` | `() => string` | 读取 `id`。 |
| `getRuntimeVersion` | `() => string` | 读取 `runtimeVersion`。 |
| `getLaunchAsset` | `() => JsonDictionary` | 读取 `launchAsset` 字典。 |
| `getBundleURL` | `() => string` | 读取 `launchAsset.url`。 |
| `getAssets` | `() => Object[] \| null` | 读取可选数组 `assets`。 |
| `getCreatedAt` | `() => string` | 读取 `createdAt`。 |
| `getScopeKey` | `() => string` | 读取 `extra.scopeKey`。 |
| `getEASProjectID` | `() => string \| null` | 读取 `extra.eas.projectId`。 |
| `getExpoGoConfigRootObject` | `() => JsonDictionary \| null` | 读取 `extra.expoGo`。 |
| `getExpoClientConfigRootObject` | `() => JsonDictionary \| null` | 读取 `extra.expoClient`。 |
| `getExpoGoSDKVersion` | `() => string \| null` | 读取 `extra.expoClient.sdkVersion`。 |
| `getStableLegacyID` / `getSlug` / `getAppKey` | `() => string \| null` | 固定返回 `null`。 |

#### `EmbeddedManifest`（继承 `Manifest`）

表示构建时嵌入应用包的本地清单。

| 成员 | 签名 | 说明 |
| --- | --- | --- |
| `getID` | `() => string` | 读取 `id`。 |
| `getCommitTimeLong` | `() => number` | 读取数值字段 `commitTime`。 |
| `getStableLegacyID` | `() => string` | 优先返回 `originalFullName`，否则回退 `getLegacyID()`。 |
| `getScopeKey` | `() => string` | 优先返回 `scopeKey`，否则回退 `getStableLegacyID()`。 |
| `getEASProjectID` | `() => string \| null` | 读取 `projectId`。 |
| `getBundleURL` | `() => string` | 读取 `bundleUrl`。 |
| `getAssets` | `() => Object[] \| null` | 读取可选数组 `assets`。 |
| `getExpoGoSDKVersion` | `() => string \| null` | 读取 `sdkVersion`。 |
| `getExpoGoConfigRootObject` / `getExpoClientConfigRootObject` | `() => JsonDictionary` | 均返回清单自身根对象 `this.json`。 |
| `getSlug` / `getAppKey` | `() => string \| null` | 读取 `slug` / `appKey`。 |

#### `ManifestFactory`

| 成员 | 签名 | 说明 |
| --- | --- | --- |
| `ManifestFactory.manifestForManifestJson` | `(manifestJson: JsonDictionary) => Manifest` | 委托 `Manifest.fromManifestJson()` 创建对应清单实例。 |
| `ManifestFactory.parse` | `(raw: string) => Manifest` | 先调用 `JsonDictionary.parse(raw)` 解析 JSON 字符串，再构造 `Manifest` 实例。 |

#### `UpdateManifest` 与 `ManifestAsset`（HarmonyOS 更新清单强校验类）

面向 `@expo-rnoh/expo-updates` 的签名线协议（wire representation）校验模型，在不重建已签名 JSON 字符串的前提下执行字段与资源完整性验证。

| 类 / 成员 | 签名 | 说明 |
| --- | --- | --- |
| `new UpdateManifest` | `(raw: string, runtime: string, projectId?: string)` | 解析并保留原始字符串 `raw`；严格校验 `id` 为标准 UUID（自动转为小写）、`createdAt` 可解析为有效时间戳、`runtimeVersion === runtime`（不符抛 `Error('Invalid ID, date or incompatible update runtime')`）；当传入非空 `projectId` 时校验 `extra.eas.projectId === projectId`（不符抛 `Error('Update belongs to a different Expo project')`）；解析 `launchAsset` 及最多 1024 项 `assets`（超出抛 `Error('Too many assets')`），并拒绝重复的资源 `key`（抛 `Error('Duplicate Expo asset key')`）。 |
| `UpdateManifest` 属性 | `id: string`、`createdAt: string`、`launchAsset: ManifestAsset`、`assets: ManifestAsset[]`、`raw: string` | 校验后的清单元数据、资源列表及原始 JSON 字符串。 |
| `new ManifestAsset` | `(data: JsonDictionary, launch: boolean)` | 解析单条更新资源并校验：`url` 须以 `https://` 开头且长度 `<= 8192`；`hash` 须符合 `^[A-Za-z0-9_-]{43}=?$`；`key` 须符合 `^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,255}$` 且不得为 `__proto__` / `constructor` / `prototype`；`extension` 在 `launch === true` 时固定为 `.js`，否则取可选 `fileExtension` 且须符合 `^\.[A-Za-z0-9_-]{1,16}$`。任一校验失败抛出 `Error('Invalid Expo update asset')`。 |
| `ManifestAsset#filename` | `() => string` | 返回 `this.hash.substring(0, 43) + this.extension`，作为本地缓存文件名。 |

### 上游 TypeScript 类型（`expo-manifests`）

上游包 `expo-manifests` 导出以下纯类型定义（与平台无关，无运行时 JS 代码）：

| 类型名称 | 说明 |
| --- | --- |
| `ExpoUpdatesManifest` | 标准 `expo-updates` 清单类型（包含 `id`、`createdAt`、`runtimeVersion`、`launchAsset`、`assets`、`metadata`、`extra?`）。 |
| `NewManifest` | `@deprecated`，`ExpoUpdatesManifest` 的旧别名。 |
| `EmbeddedManifest` | 嵌入清单类型（包含 `id`、`commitTime`、`assets`）。 |
| `BareManifest` | `@deprecated`，`EmbeddedManifest` 的旧别名。 |
| `ManifestAsset` | 上游 JS 类型 `{ url: string }`。 |
| `ManifestExtra` | 清单 `extra` 字段类型，组合 `ClientScopingConfig` 及可选的 `expoClient`、`expoGo`、`eas`。 |
| `ExpoClientConfig` | 扩展自 `ExpoConfig`，增加开发期可选的 `hostUri?: string`。 |
| `EASConfig` | `{ projectId?: string }`。 |
| `ClientScopingConfig` | `{ scopeKey?: string }`。 |
| `ExpoGoConfig` / `ExpoGoPackagerOpts` | Expo Go 开发配置与打包器选项类型。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
