# @expo-rnoh/expo-local-authentication

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-local-authentication) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/local-authentication/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-local-authentication` 的 HarmonyOS 伴生实现（原生 HAR 模块与 Config Plugin），基于 HarmonyOS `@kit.UserAuthenticationKit` 与 `@kit.CryptoArchitectureKit` 提供指纹、人脸与锁屏口令身份认证能力，与官方 `expo-local-authentication` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-local-authentication@57.0.3`，当前伴生包版本 `57.0.3-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-local-authentication
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as LocalAuthentication from 'expo-local-authentication';
```

### 应用配置与权限

本包提供内置 Config Plugin（`app.plugin.js`），并在 HAR 的 `module.json5` 与 `expo-module.config.json` 中声明了 `ohos.permission.ACCESS_BIOMETRIC` 权限。在 `app.json` 中配置插件后，执行 `expo prebuild -p harmony` 会自动将该权限写入宿主 `harmony/entry/src/main/module.json5`：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-local-authentication",
        {
          "faceIDPermission": "Allow $(PRODUCT_NAME) to use Face ID."
        }
      ]
    ]
  }
}
```

> 注：`faceIDPermission` 仅用于 iOS `NSFaceIDUsageDescription`；即使将其设为 `false`，HarmonyOS 插件仍会按需保留 `ohos.permission.ACCESS_BIOMETRIC`。

如果不使用 CNG，需确保宿主 `harmony/entry/src/main/module.json5` 的 `requestPermissions` 中包含：

```json5
{
  "name": "ohos.permission.ACCESS_BIOMETRIC"
}
```

## API 对照表

原生层注册了 `ExpoLocalAuthentication`（`LocalAuthenticationModule`）；Config Plugin 位于 `app.plugin.js`；无 JS 差异层。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `hasHardwareAsync` | `() => Promise<boolean>` | 支持。在 `ATL1` 信任等级下调用 `userAuth.getAvailableStatus()` 检测人脸（`FACE`）或指纹（`FINGERPRINT`）硬件是否存在（正常、`LOCKED`、`NOT_ENROLLED`、`PIN_EXPIRED` 均判定为具备生物识别硬件）。 |
| `supportedAuthenticationTypesAsync` | `() => Promise<AuthenticationType[]>` | 支持。检测指纹与人脸硬件支持情况，依次返回 `AuthenticationType.FINGERPRINT`（`1`）和/或 `AuthenticationType.FACIAL_RECOGNITION`（`2`）。HarmonyOS 不提供虹膜认证类型，不返回 `AuthenticationType.IRIS`（`3`）。 |
| `isEnrolledAsync` | `() => Promise<boolean>` | 支持。在 `ATL1` 信任等级下检查设备是否已录入人脸或指纹（正常或 `LOCKED` 均返回 `true`）。 |
| `getEnrolledLevelAsync` | `() => Promise<SecurityLevel>` | 支持。按安全等级从高到低依次检测已录入凭据：人脸/指纹满足 `ATL3` -> `SecurityLevel.BIOMETRIC_STRONG`（`3`）；满足 `ATL1` -> `SecurityLevel.BIOMETRIC_WEAK`（`2`）；仅锁屏密码（`PIN`）满足 `ATL1` -> `SecurityLevel.SECRET`（`1`）；均未录入 -> `SecurityLevel.NONE`（`0`）。 |
| `authenticateAsync` | `(options?: LocalAuthenticationOptions) => Promise<LocalAuthenticationResult>` | 支持。通过 `cryptoFramework.createRandom().generateRandomSync(32)` 生成 32 字节随机挑战值，调用 `userAuth.getUserAuthInstance()` 拉起系统统一身份认证控件；若已有进行中的认证会话，重复调用直接返回 `{ success: false, error: 'app_cancel' }`。<br>- **`promptMessage`**：经上游校验为非空字符串（默认 `'Authenticate'`）后设为系统认证框 `WidgetParam.title`（超过 500 字符自动截断）。<br>- **`biometricsSecurityLevel`**：`'strong'` 对应 `AuthTrustLevel.ATL3`，其他/默认（`'weak'`）对应 `AuthTrustLevel.ATL1`。<br>- **`disableDeviceFallback`**（默认 `false`）：为 `false` 时允许回退至设备 `PIN` 口令（当 `strong` 等级下无可用生物识别且 `PIN` 仅支持 `ATL1` 时，自动降级为 `ATL1` 以允许口令认证）；为 `true` 时仅允许人脸/指纹认证。<br>- **忽略的平台专属参数**：`cancelLabel`、`promptSubtitle`、`promptDescription`、`requireConfirmation`、`fallbackLabel`（鸿蒙系统认证弹窗仅支持设置 `title`）。 |
| `cancelAuthenticate` | `() => Promise<void>` | 支持（上游标注 `@platform android`，HarmonyOS 同步支持）。主动取消当前活跃的 `UserAuthInstance` 认证会话，并使挂起的 `authenticateAsync()` 返回 `{ success: false, error: 'app_cancel' }`。模块销毁（`OnDestroy`）时同样会自动取消活跃会话。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `AuthenticationType` | `FINGERPRINT = 1`, `FACIAL_RECOGNITION = 2`, `IRIS = 3` | HarmonyOS 支持 `FINGERPRINT` 与 `FACIAL_RECOGNITION`，不会返回 `IRIS`。 |
| `SecurityLevel` | `NONE = 0`, `SECRET = 1`, `BIOMETRIC_WEAK = 2`, `BIOMETRIC_STRONG = 3` | 全部支持（已废弃的 `BIOMETRIC` 在非 Android 平台上指向 `BIOMETRIC_STRONG`）。 |
| `BiometricsSecurityLevel` | `'weak' \| 'strong'` | 分别映射至 HarmonyOS `AuthTrustLevel.ATL1` 与 `AuthTrustLevel.ATL3`。 |
| `LocalAuthenticationOptions` | `{ promptMessage?, promptSubtitle?, promptDescription?, cancelLabel?, disableDeviceFallback?, requireConfirmation?, biometricsSecurityLevel?, fallbackLabel? }` | HarmonyOS 实际生效字段为 `promptMessage`、`disableDeviceFallback` 与 `biometricsSecurityLevel`。 |
| `LocalAuthenticationResult` | `{ success: true } \| { success: false; error: LocalAuthenticationError; warning?: string }` | 认证成功返回 `{ success: true }`；失败或取消返回 `{ success: false, error }`（HarmonyOS 不附带 `warning`）。 |

### Error codes（`LocalAuthenticationResult.error`）

| 错误值 | HarmonyOS 映射来源 |
| --- | --- |
| `not_enrolled` | `UserAuthResultCode.NOT_ENROLLED`，或启动前检测无已录入凭据且存在 `NOT_ENROLLED`。 |
| `lockout` | `UserAuthResultCode.LOCKED`。 |
| `user_cancel` | 用户手动取消系统认证弹窗（`UserAuthResultCode.CANCELED`）。 |
| `app_cancel` | 调用 `cancelAuthenticate()`、模块销毁或存在并发认证会话冲突。 |
| `user_fallback` | `UserAuthResultCode.CANCELED_FROM_WIDGET`。 |
| `timeout` | `UserAuthResultCode.TIMEOUT`。 |
| `not_available` | `TYPE_NOT_SUPPORT`、`TRUST_LEVEL_NOT_SUPPORT`、权限拒绝（`201`），或当前条件下无可用认证方式。 |
| `unable_to_process` | `UserAuthResultCode.BUSY`。 |
| `passcode_not_set` | `UserAuthResultCode.PIN_EXPIRED`。 |
| `unknown` | 参数错误（`401`、`12500008`）或 `UserAuthResultCode.GENERAL_ERROR`。 |
| `authentication_failed` | `UserAuthResultCode.FAIL` 或其他未分类结果码。 |

### Permissions

| 权限名 | 声明方式与说明 |
| --- | --- |
| `ohos.permission.ACCESS_BIOMETRIC` | 已通过 HAR `module.json5`、`expo-module.config.json` 与 `app.plugin.js` 自动配置，用于调用 HarmonyOS 生物特征身份认证接口。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
