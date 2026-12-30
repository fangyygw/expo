# @expo-rnoh/expo-device

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-device) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/device/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-device` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.BasicServicesKit`、`@kit.PerformanceAnalysisKit` 与 `@kit.DeviceSecurityKit` 提供设备硬件、系统版本、内存、运行时间、系统能力探测与本地完整性检测等信息，与官方 `expo-device` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-device@57.0.2`，当前伴生包版本 `57.0.2-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-device
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Device from 'expo-device';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

> **安全检测前置条件**：调用 `isRootedExperimentalAsync()` 依赖 HarmonyOS `@kit.DeviceSecurityKit` 的本地系统完整性检测（`safetyDetect.checkSysIntegrityOnLocal()`），要求设备系统为 **API 18+**、具备 `SystemCapability.Security.SafetyDetect` 能力，且应用已在 AppGallery Connect（AGC）开通 Device Security 安全检测服务并配置对应签名 Profile；不满足条件时将抛出 `ERR_UNAVAILABLE`。

## API 对照表

原生层注册了 `ExpoDevice`（`DeviceModule`）；JS 差异层位于 `overlay/src/ExpoDevice.harmony.ts`。

### Constants

| API | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isDevice` | `boolean` | 支持。检查 `deviceInfo.productModel`、`deviceInfo.brand` 与 `deviceInfo.hardwareModel`（忽略大小写）是否包含 `'emulator'`；不包含返回 `true`（真机），否则返回 `false`（模拟器）。 |
| `brand` | `string \| null` | 支持。来自 `deviceInfo.brand`，空字符串转为 `null`。 |
| `manufacturer` | `string \| null` | 支持。来自 `deviceInfo.manufacture`，空字符串转为 `null`。 |
| `modelId` | `string \| null` | 固定为 `null`。上游为 iOS 专属字段（与 Android 行为一致）。 |
| `modelName` | `string \| null` | 支持。来自 `deviceInfo.productModel`，空字符串转为 `null`。 |
| `designName` | `string \| null` | 支持。来自 `deviceInfo.hardwareModel`，空字符串转为 `null`。 |
| `productName` | `string \| null` | 支持。来自 `deviceInfo.productSeries`，空字符串转为 `null`。 |
| `deviceType` | `DeviceType \| null` | 支持。由 `deviceInfo.deviceType` 映射：`'default'` / `'phone'` -> `PHONE`（`1`）、`'tablet'` -> `TABLET`（`2`）、`'2in1'` / `'pc'` -> `DESKTOP`（`3`）、`'tv'` -> `TV`（`4`），其他返回 `UNKNOWN`（`0`）。 |
| `deviceYearClass` | `number \| null` | 固定为 `null`。HarmonyOS 原生侧未提供设备年份分级数据。 |
| `totalMemory` | `number \| null` | 支持（需 `SystemCapability.HiviewDFX.HiProfiler.HiDebug`）。通过 `hidebug.getSystemMemInfo().totalMem * 1024` 返回系统总内存字节数；能力不可用或读取异常时返回 `null`。 |
| `supportedCpuArchitectures` | `string[] \| null` | 支持。按逗号拆分 `deviceInfo.abiList` 并去除首尾空白；若为空列表则返回 `null`。 |
| `osName` | `string \| null` | 支持。固定返回 `'HarmonyOS'`。 |
| `osVersion` | `string \| null` | 支持。来自 `deviceInfo.osFullName`，空字符串转为 `null`。 |
| `osBuildId` | `string \| null` | 支持。来自 `deviceInfo.displayVersion`，空字符串转为 `null`。 |
| `osInternalBuildId` | `string \| null` | 支持。来自 `String(deviceInfo.buildVersion)`。 |
| `osBuildFingerprint` | `string \| null` | 支持。优先返回 `deviceInfo.versionId`（非空时），否则回退为 `deviceInfo.buildRootHash`；空字符串转为 `null`。 |
| `platformApiLevel` | `number \| null` | 支持。来自 `deviceInfo.sdkApiVersion`（HarmonyOS API Level 整数）。 |
| `deviceName` | `string \| null` | 支持。当设备支持 `SystemCapability.Applications.Settings.Core` 时，依次尝试读取 `settings.general.DEVICE_NAME`（默认共享域与 `settings.domainName.USER_PROPERTY` 域）的用户自定义设备名称；不可用或为空时依次回退至 `deviceInfo.marketName` 与 `deviceInfo.productModel`。 |

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getDeviceTypeAsync` | `() => Promise<DeviceType>` | 支持。异步返回与 `deviceType` 常量一致的 `DeviceType` 枚举值。 |
| `getUptimeAsync` | `() => Promise<number>` | 支持。调用 `@kit.BasicServicesKit` 的 `systemDateTime.getUptime(systemDateTime.TimeType.STARTUP)` 返回自系统开机以来的毫秒数；失败时抛出 `ERR_DEVICE_UPTIME`。 |
| `getMaxMemoryAsync` | `() => Promise<number>` | 支持（需 `SystemCapability.HiviewDFX.HiProfiler.HiDebug`）。调用 `hidebug.getAppMemoryLimit().rssLimit * 1024` 返回当前应用 RSS 内存上限（字节）；若系统无限制（返回 `0` 或超出安全整数），原生返回 `-1` 并由上游 JS 转为 `Number.MAX_SAFE_INTEGER`。失败抛出 `ERR_DEVICE_MAX_MEMORY`；若设备不支持 `HiDebug` 能力则抛出 `UnavailabilityError`。 |
| `isRootedExperimentalAsync` | `() => Promise<boolean>` | 支持（受设备与 AGC 服务条件限制）。基于 `@kit.DeviceSecurityKit` 的 `safetyDetect.checkSysIntegrityOnLocal()` 执行本地系统完整性检测：<br>- `basicIntegrity === true` 返回 `false`。<br>- `basicIntegrity === false` 且 `detail` 含 `'jailbreak'`、`'unlock'` 或 `'attack'` 返回 `true`。<br>- `basicIntegrity === false` 且 `detail` 仅包含 `'emulator'` 时返回 `false`。<br>- 其他 `basicIntegrity === false` 情况返回 `true`。<br>设备不支持 `SystemCapability.Security.SafetyDetect`、API 低于 18，或底层返回 `201`/`801`/`1010800004` 时抛出 `ERR_UNAVAILABLE`；其他错误或响应格式非法时抛出 `ERR_DEVICE_ROOT_CHECK`。 |
| `hasPlatformFeatureAsync` | `(feature: string) => Promise<boolean>` | 支持（适配 HarmonyOS 系统能力）。接受以 `'SystemCapability.'` 开头的鸿蒙系统能力标识（例如 `'SystemCapability.Applications.Settings.Core'`），底层调用 `canIUse(capability)` 判断支持情况；传入非字符串或非 `'SystemCapability.'` 前缀（如 Android 特征字符串）时返回 `false`。 |
| `getPlatformFeaturesAsync` | `() => Promise<string[]>` | 不支持（Android 专属）。HarmonyOS 不提供枚举全部系统能力的 API，原生未实现该方法，上游 JS 侧直接返回空数组 `[]`。 |
| `isSideLoadingEnabledAsync` | `() => Promise<boolean>` | 不支持（Android 专属）。原生未实现该方法，调用将抛出 `UnavailabilityError`。 |

### Enums

| 名称 | 枚举成员 | HarmonyOS 说明 |
| --- | --- | --- |
| `DeviceType` | `UNKNOWN = 0`, `PHONE = 1`, `TABLET = 2`, `DESKTOP = 3`, `TV = 4` | 全部支持，由 `deviceInfo.deviceType` 精确映射（含 `2in1`/`pc` -> `DESKTOP`）。 |

### Error codes

| 错误码 / 异常 | 触发条件 |
| --- | --- |
| `ERR_UNAVAILABLE` | `isRootedExperimentalAsync()` 所在设备缺少 `SystemCapability.Security.SafetyDetect`、系统 API 低于 18，或 `safetyDetect.checkSysIntegrityOnLocal()` 返回错误码 `201`、`801`、`1010800004`（权限/能力受限或未在 AGC 开通服务与签名配置）。 |
| `ERR_DEVICE_ROOT_CHECK` | `isRootedExperimentalAsync()` 执行系统完整性检测失败，或返回的 JSON 缺少合法的 `basicIntegrity` 字段。 |
| `ERR_DEVICE_MAX_MEMORY` | `getMaxMemoryAsync()` 调用 `hidebug.getAppMemoryLimit()` 失败。 |
| `ERR_DEVICE_UPTIME` | `getUptimeAsync()` 调用 `systemDateTime.getUptime()` 失败。 |
| `UnavailabilityError` | 调用 Android 专属的 `isSideLoadingEnabledAsync()`，或在不支持 `HiDebug` 能力的设备上调用 `getMaxMemoryAsync()`。 |

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
