# @expo-rnoh/expo-age-range

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-age-range) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/age-range/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-age-range` 的 HarmonyOS 伴生实现（原生 HAR 模块），基于 HarmonyOS `@kit.AccountKit` 的未成年人保护服务（`minorsProtection`）提供未成年人模式支持性检测与年龄段读取能力，与官方 `expo-age-range` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-age-range@57.0.5`，当前伴生包版本 `57.0.5-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-age-range
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as AgeRange from 'expo-age-range';
```

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限。

> **平台差异提示**：上游 `expo-age-range` 在 iOS 上使用 Apple Declared Age Range、在 Android 上使用 Google Play Age Signals。在 HarmonyOS 上，本伴生包对接的是 `@kit.AccountKit` 的 `minorsProtection`（系统未成年人保护模式），因此面向 iOS 监管弹窗与 Google Play 年龄信号的专属接口在 HarmonyOS 上为空操作或返回 `null`。

## API 对照表

原生层注册了 `ExpoAgeRange`（`AgeRangeModule`）；无 JS 差异层与 Config Plugin。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isEligibleForAgeFeaturesAsync` | `() => Promise<boolean \| null>` | 支持（映射至系统未成年人模式支持性）。检查设备是否具备 `SystemCapability.AuthenticationServices.HuaweiID.MinorsProtection` 且 `minorsProtection.supportMinorsMode()` 返回 `true`；不具备能力或调用异常时返回 `false`。 |
| `requestAgeRangeAsync` | `(options: AgeRangeRequest) => Promise<AgeRangeResponse>` | 支持（基于鸿蒙未成年人保护信息）。<br>- 若设备不支持未成年人模式，直接返回 `{ lowerBound: null, upperBound: null, ageRangeDeclaration: null }`。<br>- 若支持，调用 `@kit.AccountKit` 的 `minorsProtection.getMinorsProtectionInfo()`：当 `minorsProtectionMode` 为 `true` 且存在 `ageGroup` 时，将 `ageGroup.lowerAge` / `ageGroup.upperAge` 映射为 `lowerBound` / `upperBound` 返回；未开启未成年人模式或无 `ageGroup` 时，两者均为 `null`。<br>- **平台差异**：HarmonyOS 原生忽略 `options` 中的 `threshold1` / `threshold2` / `threshold3`（年龄段由系统未成年人保护设置决定，不弹出自定义阈值授权框）；返回对象的 `ageRangeDeclaration` 固定为 `null`，不返回 iOS/Android 专属扩展字段（如 `activeParentalControls`、`installId`、`ageRangeSource`、`significantChangeStatus` 等）。 |
| `getRequiredRegulatoryFeaturesAsync` | `() => Promise<AgeRangeRegulatoryFeature[] \| null>` | 不适用（iOS 26.4+ 专属）。上游 JS 仅在 `Platform.OS === 'ios'` 时调用原生，HarmonyOS 始终返回 `null`。 |
| `showSignificantUpdateAcknowledgmentAsync` | `(updateDescription: string) => Promise<void>` | 不适用（iOS 26.4+ 专属）。上游 JS 仅在 `Platform.OS === 'ios'` 时调用原生，HarmonyOS 为空操作（直接 resolve，不展示界面）。 |
| `requestAgeSignalsAccessAsync` | `() => Promise<AgeSignalsStatus \| null>` | 不适用（Android Google Play Age Signals 专属）。HarmonyOS 使用未成年人保护信息而非 Google Play 年龄信号；上游 JS 仅在 `Platform.OS === 'android'` 时调用原生，HarmonyOS 始终返回 `null`。 |
| `setFakeAgeSignals` | `(fake: FakeAgeSignals \| null) => void` | 不适用（Android Google Play `FakeAgeSignalsManager` 专属）。上游 JS 仅在 `Platform.OS === 'android'` 时调用原生，HarmonyOS 为空操作，无法注入模拟的 Google Play 年龄信号。 |

### Types

| 名称 | 说明 |
| --- | --- |
| `AgeRangeRequest` | `{ threshold1: number; threshold2?: number; threshold3?: number }`。调用 `requestAgeRangeAsync()` 时需满足 TypeScript 类型要求，但 HarmonyOS 原生不读取阈值字段。 |
| `AgeRangeResponse` | HarmonyOS 实际返回 `{ lowerBound: number \| null; upperBound: number \| null; ageRangeDeclaration: null }`；其余 iOS/Android 扩展字段在 HarmonyOS 上不返回。 |
| `AgeRangeRegulatoryFeature` | iOS 26.4+ 监管特性字符串联合类型（HarmonyOS 不使用）。 |
| `AgeSignalsStatus` | Android Play Age Signals 共享状态类型（HarmonyOS 不使用）。 |
| `FakeAgeSignals` | Android 测试模拟信号配置类型（HarmonyOS 不使用）。 |

### Error codes

原生模块未定义额外的自定义 `ExpoError` 错误码；若底层 `minorsProtection.getMinorsProtectionInfo()` 抛出系统异常（`BusinessError`），将直接 reject 返回给调用方。

### Permissions

本包无需任何 HarmonyOS 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
