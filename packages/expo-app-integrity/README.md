# @expo-rnoh/app-integrity

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-app-integrity) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/app-integrity/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `@expo/app-integrity` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 TypeScript 类型扩展），基于 HarmonyOS `@kit.DeviceSecurityKit`（`safetyDetect`）提供系统完整性校验能力，与官方 `@expo/app-integrity` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `@expo/app-integrity@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install @expo/app-integrity
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as AppIntegrity from '@expo/app-integrity';
import { Platform } from 'react-native';

if (Platform.OS === 'harmony' && AppIntegrity.isSupported) {
  const jwsResult = await AppIntegrity.checkSystemIntegrityAsync(nonce);
  // 将 jwsResult 发送至业务服务端，结合华为 Device Security 服务完成验签与完整性核验
}
```

> **HarmonyOS 专属类型扩展说明**：本伴生包内置 `harmony.d.ts`（通过 `declare module '@expo/app-integrity'` 扩展上游模块类型），并在 JS 差异层 `overlay/src/AppIntegrity.ts` 中新增导出 HarmonyOS 专属方法 `checkSystemIntegrityAsync(nonce: string): Promise<string>`。在接入 `@expo-rnoh/expo` 的项目中，可直接从 `@expo/app-integrity` 导入并获得完整 TypeScript 类型提示。

本包不包含 Config Plugin，也无需在 `module.json5` 中声明额外系统权限（底层依赖设备能力 `SystemCapability.Security.SafetyDetect` 及应用在 AGC / 华为设备安全服务侧的常规配置）。

## API 对照表

原生层注册模块 `ExpoAppIntegrity`（`AppIntegrityModule`）；JS 差异层位于 `overlay/src/AppIntegrity.ts` 与 `overlay/src/ExpoAppIntegrity.types.ts`；类型扩展位于 `harmony.d.ts`。

### Constants

| API | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isSupported` | `boolean` | **已支持（JS 差异扩展）**。上游仅在 iOS 读取原生 `ExpoAppIntegrity.isSupported`（其他平台固定为 `true`）；本伴生包在 `overlay/src/AppIntegrity.ts` 中针对 HarmonyOS 同步读取原生常量 `ExpoAppIntegrity.isSupported`，底层通过 `canIUse('SystemCapability.Security.SafetyDetect')` 实时检测设备是否支持系统完整性校验。 |

### Methods

#### HarmonyOS 专属扩展（`harmony.d.ts` / `overlay/src/AppIntegrity.ts`）

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `checkSystemIntegrityAsync` | `(nonce: string) => Promise<string>` | **HarmonyOS 专属支持**。原生先检测 `canIUse('SystemCapability.Security.SafetyDetect')`（不支持则抛出 `ERR_UNSUPPORTED`），随后调用 `@kit.DeviceSecurityKit` 的 `safetyDetect.checkSysIntegrity({ nonce })` 并返回 `signed.result` 签名校验结果字符串（需由业务服务端结合华为安全检测服务验证）。在非 HarmonyOS 平台上调用会抛出 `Error('HarmonyOS system integrity is unavailable on this platform')`。 |

#### iOS / Android 平台专属接口（HarmonyOS 行为说明）

`@expo/app-integrity` 上游接口按平台划分为 Apple App Attest（iOS）、Google Play Integrity（Android）与 Android Keystore Hardware Attestation（Android），在 HarmonyOS 上均按平台守卫处理：

| API | 签名 | 归属平台 | HarmonyOS 行为与说明 |
| --- | --- | --- | --- |
| `generateKeyAsync` | `() => Promise<string>` | iOS（App Attest） | **不支持（iOS 专属）**。在 HarmonyOS 上调用直接抛出 `Error('generateAssertion is only available on iOS')`（保留上游错误文案）。 |
| `attestKeyAsync` | `(keyId: string, challenge: string) => Promise<string>` | iOS（App Attest） | **不支持（iOS 专属）**。在 HarmonyOS 上调用直接抛出 `Error('generateAssertion is only available on iOS')`（保留上游错误文案）。 |
| `generateAssertionAsync` | `(keyId: string, challenge: string) => Promise<string>` | iOS（App Attest） | **不支持（iOS 专属）**。在 HarmonyOS 上调用直接抛出 `Error('generateAssertion is only available on iOS')`。 |
| `prepareIntegrityTokenProviderAsync` | `(cloudProjectNumber: string) => Promise<void>` | Android（Play Integrity） | **不支持（Android 专属）**。在 HarmonyOS 上调用直接抛出 `Error('prepareIntegrityTokenProvider is only available on Android')`。 |
| `requestIntegrityCheckAsync` | `(requestHash: string) => Promise<string>` | Android（Play Integrity） | **不支持（Android 专属）**。在 HarmonyOS 上调用直接抛出 `Error('requestIntegrityCheck is only available on Android')`。 |
| `isHardwareAttestationSupportedAsync` | `() => Promise<boolean>` | Android（Hardware Attestation） | **Android 专属（安全降级）**。在 HarmonyOS 及非 Android 平台上不抛错，直接返回 `Promise<false>`。 |
| `generateHardwareAttestedKeyAsync` | `(keyAlias: string, challenge: string) => Promise<void>` | Android（Hardware Attestation） | **不支持（Android 专属）**。在 HarmonyOS 上调用直接抛出 `Error('generateHardwareAttestedKey is only available on Android')`。 |
| `getAttestationCertificateChainAsync` | `(keyAlias: string) => Promise<string[]>` | Android（Hardware Attestation） | **不支持（Android 专属）**。在 HarmonyOS 上调用直接抛出 `Error('getAttestationCertificateChain is only available on Android')`。 |

### Error codes

| 错误码 / 异常类型 | 触发条件 |
| --- | --- |
| `ERR_UNSUPPORTED` | 调用 `checkSystemIntegrityAsync` 时当前设备不支持 `SystemCapability.Security.SafetyDetect`。 |
| `Error`（JS 平台守卫） | 在 HarmonyOS 上调用 iOS 专属方法或 Android 专属写/校验方法，或在非 HarmonyOS 平台上调用 `checkSystemIntegrityAsync`。 |
| DeviceSecurityKit 系统错误 | 底层 `safetyDetect.checkSysIntegrity` 调用失败（例如 `nonce` 参数不符合长度/格式要求、网络连接失败或应用签名校验异常）时透传底层 `BusinessError`。 |

### Permissions

本包无需任何额外的 HarmonyOS `module.json5` 系统权限。

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
