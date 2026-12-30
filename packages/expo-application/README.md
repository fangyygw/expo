# @expo-rnoh/expo-application

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-application) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/application/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-application` 的 HarmonyOS 伴生原生实现，基于 HarmonyOS `@kit.AbilityKit` 的 `bundleManager` 读取应用包名、显示名称、版本信息及安装/更新时间，与官方 `expo-application` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-application@57.0.3`，当前伴生包版本 `57.0.3-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-application
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Application from 'expo-application';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

## API 对照表

原生层注册了 `ExpoApplication`（`ApplicationModule`）模块，通过 `bundleManager.getBundleInfoForSelfSync(bundleManager.BundleFlag.GET_BUNDLE_INFO_WITH_APPLICATION)` 获取当前应用的 `BundleInfo` 与 `ApplicationInfo`。

### Constants

| 常量 | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `applicationId` | `string \| null` | 支持。返回 HarmonyOS `BundleInfo.name`（即应用 `bundleName`，例如 `"com.example.app"`）；读取失败时为 `null`。 |
| `applicationName` | `string \| null` | 支持。按顺序通过 `resourceManager.getStringSync(appInfo.labelId)`、`resourceManager.getStringSync(appInfo.labelResource)` 或非 `$string:` 前缀的 `appInfo.label` 解析应用显示名称；无法解析时为 `null`。 |
| `nativeApplicationVersion` | `string \| null` | 支持。返回 HarmonyOS `BundleInfo.versionName`（应用可读版本名，例如 `"1.0.0"`）；读取失败时为 `null`。 |
| `nativeBuildVersion` | `string \| null` | 支持。返回 `String(BundleInfo.versionCode)`（应用内部构建版本号的字符串形式）；读取失败时为 `null`。 |

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getInstallationTimeAsync` | `() => Promise<Date>` | 支持。实时读取 `BundleInfo`，优先取 `installTime`（`> 0` 时），否则回退到 `firstInstallTime`；JS 层将毫秒时间戳转换为 `Date` 对象返回。若时间戳 `<= 0` 则抛出 `ERR_APPLICATION_INSTALLATION_TIME`。 |
| `getLastUpdateTimeAsync` | `() => Promise<Date>` | 支持。实时读取 `BundleInfo.updateTime` 并由 JS 层转换为 `Date` 对象返回（上游文档标注为 Android API，HarmonyOS 已原生支持）。若 `updateTime <= 0` 则抛出 `ERR_APPLICATION_UPDATE_TIME`。 |
| `getAndroidId` | `() => string` | **不支持（Android 专属，平台差异）**。HarmonyOS 不生成 Android ID，上游 JS 层检测到 `Platform.OS !== 'android'` 会直接抛出 `UnavailabilityError('expo-application', 'androidId')`。 |
| `getInstallReferrerAsync` | `() => Promise<string>` | **不支持（Android 专属，平台差异）**。HarmonyOS 未接入 Google Play Install Referrer，原生未实现该方法，调用将抛出 `UnavailabilityError('expo-application', 'getInstallReferrerAsync')`。 |
| `getIosIdForVendorAsync` | `() => Promise<string \| null>` | **不支持（iOS 专属）**。原生未实现，调用将抛出 `UnavailabilityError('expo-application', 'getIosIdForVendorAsync')`。 |
| `getIosApplicationReleaseTypeAsync` | `() => Promise<ApplicationReleaseType>` | **不支持（iOS 专属）**。原生未实现，调用将抛出 `UnavailabilityError('expo-application', 'getApplicationReleaseTypeAsync')`。 |
| `getIosPushNotificationServiceEnvironmentAsync` | `() => Promise<PushNotificationServiceEnvironment>` | **不支持（iOS 专属）**。原生未实现，调用将抛出 `UnavailabilityError('expo-application', 'getPushNotificationServiceEnvironmentAsync')`。 |

### Enums & Types

| 名称 | 值 / 定义 | 说明 |
| --- | --- | --- |
| `ApplicationReleaseType` | `UNKNOWN = 0`, `SIMULATOR = 1`, `ENTERPRISE = 2`, `DEVELOPMENT = 3`, `AD_HOC = 4`, `APP_STORE = 5` | iOS 应用发布类型枚举（仅配合 iOS 专属方法使用）。 |
| `PushNotificationServiceEnvironment` | `'development' \| 'production' \| null` | iOS APNs 推送环境类型（仅配合 iOS 专属方法使用）。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_APPLICATION_PACKAGE_NAME_NOT_FOUND` | 调用 `getInstallationTimeAsync` 或 `getLastUpdateTimeAsync` 时 `bundleManager.getBundleInfoForSelfSync()` 失败。 |
| `ERR_APPLICATION_INSTALLATION_TIME` | `BundleInfo` 中的 `installTime` 与 `firstInstallTime` 均 `<= 0`，无法获取有效安装时间。 |
| `ERR_APPLICATION_UPDATE_TIME` | `BundleInfo` 中的 `updateTime <= 0`，无法获取有效更新时间。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
