# @expo-rnoh/expo-secure-store

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-secure-store) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/securestore/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-secure-store` 的 HarmonyOS 伴生实现（ArkTS 原生模块与 HarmonyOS Config Plugin），基于 HarmonyOS `@kit.AssetStoreKit`（关键资产存储服务）、`@kit.UserAuthenticationKit`（统一用户认证）与 `@kit.CryptoArchitectureKit` 提供硬件级加密键值存储与生物识别保护能力，与官方 `expo-secure-store` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-secure-store@57.0.4`，当前伴生包版本 `57.0.4-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-secure-store
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as SecureStore from 'expo-secure-store';

await SecureStore.setItemAsync('auth_token', 'secret-value');
const token = await SecureStore.getItemAsync('auth_token');
```

### Config Plugin 配置

本包包含 HarmonyOS Config Plugin（`app.plugin.js`）。在 `app.json` / `app.config.js` 中启用插件后，执行 `npx expo prebuild -p harmony` 会自动向 `harmony/entry/src/main/module.json5` 注入生物识别权限 `ohos.permission.ACCESS_BIOMETRIC`：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-secure-store",
        {
          "faceIDPermission": "允许 $(PRODUCT_NAME) 使用 Face ID 访问安全存储",
          "configureAndroidBackup": true
        }
      ]
    ]
  }
}
```

| 插件配置项 | 适用平台 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `faceIDPermission` | iOS | iOS 专属配置（设置 `NSFaceIDUsageDescription`）。HarmonyOS 侧忽略该参数，无论设为字符串还是 `false`，均会为应用注入 `ohos.permission.ACCESS_BIOMETRIC`。 |
| `configureAndroidBackup` | Android | Android 专属配置（自动备份排除规则）。HarmonyOS 侧忽略该参数。 |

## API 对照表

原生层注册 `ExpoSecureStore` 模块（`SecureStoreModule`），JS 层直接复用上游 `expo-secure-store`。原生侧以 `SHA-256(JSON.stringify(['expo-secure-store', keychainService ?? '', key]))` 作为 `asset.Tag.ALIAS` 存储于 `@kit.AssetStoreKit`，单条密文受 HarmonyOS AssetStore 1024 字节硬件限制（含内部 1 字节编码前缀，UTF-8 编码后有效值上限为 **1023 字节**）。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。检测原生模块 `ExpoSecureStore.getValueWithKeyAsync` 是否可用，HarmonyOS 上返回 `true`。 |
| `canUseBiometricAuthentication` | `() => boolean` | 支持。通过 `userAuth.getAvailableStatus()` 检测设备是否支持并已录入达到 `AuthTrustLevel.ATL3` 可信等级的人脸（`FACE`）或指纹（`FINGERPRINT`）认证；满足任一条件返回 `true`，否则返回 `false`。 |
| `setItemAsync` | `(key: string, value: string, options?: SecureStoreOptions) => Promise<void>` | 支持。上游 JS 校验 `key` 非空且仅含字母、数字、`.`、`-`、`_`（`/^[\w.-]+$/`），`value` 须为字符串且 UTF-8 编码后不超过 1023 字节（超出抛 `ERR_SECURESTORE_VALUE_TOO_LARGE`）。以 `ConflictResolution.OVERWRITE` 写入 AssetStore。若 `options.requireAuthentication` 为 `true`，会先弹出人脸/指纹认证并记录当前已录入生物特征状态快照（`userAuth.getEnrolledState`），同时设置 `AUTH_TYPE = ANY` 与 `REQUIRE_PASSWORD_SET = true`。 |
| `getItemAsync` | `(key: string, options?: SecureStoreOptions) => Promise<string \| null>` | 支持。从 AssetStore 查询对应条目；条目不存在返回 `null`。若条目受生物识别保护，先通过 `asset.preQuery` 获取 challenge 并弹出系统认证窗口（`authenticationPrompt` 为标题，默认 `'验证后访问安全存储'`，超长截断至 500 字符），认证通过后携带 `AUTH_TOKEN` 读取数据并在 `finally` 中执行 `asset.postQuery`。若检测到设备生物特征录入状态与写入时相比已变更，将自动删除该失效条目并返回 `null`。 |
| `deleteItemAsync` | `(key: string, options?: SecureStoreOptions) => Promise<void>` | 支持。调用 `asset.remove()` 删除对应 `key`（及 `keychainService`）的条目；条目不存在时静默成功，不报错。 |
| `setItem` | `(key: string, value: string, options?: SecureStoreOptions) => void` | 支持（受限）。调用 `asset.addSync()` 同步写入（同样受 1023 字节 UTF-8 上限约束）。**不支持 `requireAuthentication: true`**，传入时将抛出 `ERR_SECURESTORE_ASYNC_REQUIRED`，需改用 `setItemAsync`。 |
| `getItem` | `(key: string, options?: SecureStoreOptions) => string \| null` | 支持（受限）。调用 `asset.querySync()` 同步读取；不存在返回 `null`。**不支持 `requireAuthentication: true` 或读取受认证保护的条目**，触发时将抛出 `ERR_SECURESTORE_ASYNC_REQUIRED`，需改用 `getItemAsync`。 |

### Constants

原生模块导出以下 7 个 `KeychainAccessibilityConstant` 常量，用于在 `options.keychainAccessible` 中配置条目可访问时机：

| 常量 | 数值 | HarmonyOS 映射与说明 |
| --- | --- | --- |
| `AFTER_FIRST_UNLOCK` | `0` | 映射为 `asset.Accessibility.DEVICE_FIRST_UNLOCKED`（设备重启首次解锁后可访问）。 |
| `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY` | `1` | 映射为 `asset.Accessibility.DEVICE_FIRST_UNLOCKED`（HarmonyOS 本地 AssetStore 不区分备份迁移标志）。 |
| `ALWAYS` | `2` | `@deprecated`。映射为 `asset.Accessibility.DEVICE_POWERED_ON`（开机即可访问）。 |
| `WHEN_PASSCODE_SET_THIS_DEVICE_ONLY` | `3` | 映射为 `asset.Accessibility.DEVICE_UNLOCKED` 并额外设置 `asset.Tag.REQUIRE_PASSWORD_SET = true`（要求设备已设置锁屏密码）。 |
| `ALWAYS_THIS_DEVICE_ONLY` | `4` | `@deprecated`。映射为 `asset.Accessibility.DEVICE_POWERED_ON`。 |
| `WHEN_UNLOCKED` | `5` | 默认策略。映射为 `asset.Accessibility.DEVICE_UNLOCKED`（仅设备解锁状态下可访问）。 |
| `WHEN_UNLOCKED_THIS_DEVICE_ONLY` | `6` | 映射为 `asset.Accessibility.DEVICE_UNLOCKED`。 |

### Types

#### `SecureStoreOptions`

| 字段 | 类型 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `keychainService` | `string` | 支持。作为命名空间与 `key` 一同参与 SHA-256 别名计算；写入时指定了该字段，读取与删除时必须传入相同值。 |
| `requireAuthentication` | `boolean` | 支持（仅限异步接口 `setItemAsync` / `getItemAsync`）。启用基于 `AuthTrustLevel.ATL3` 的人脸/指纹认证保护；需设备已录入生物特征，未录入时抛出 `ERR_SECURESTORE_AUTH_UNAVAILABLE`。 |
| `authenticationPrompt` | `string` | 支持。自定义系统生物识别认证弹窗标题；为空白时默认使用 `'验证后访问安全存储'`，超过 500 字符自动截断。 |
| `keychainAccessible` | `KeychainAccessibilityConstant` | 支持。按上表映射到 `asset.Accessibility`（及 `REQUIRE_PASSWORD_SET`）；传入非法整数抛出 `ERR_SECURESTORE_INVALID_OPTIONS`。 |
| `accessGroup` | `string` | **iOS 专属属性**。HarmonyOS 平台上忽略该选项。 |

| 类型名称 | 定义 | 说明 |
| --- | --- | --- |
| `KeychainAccessibilityConstant` | `number` | 可访问性常量数值类型（取值 `0`–`6`）。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_SECURESTORE_INVALID_KEY` | 原生侧收到空字符串或非字符串的键名。 |
| `ERR_SECURESTORE_INVALID_VALUE` | 原生侧收到非字符串（且非 `null`）的值。 |
| `ERR_SECURESTORE_INVALID_OPTIONS` | `options.keychainAccessible` 不是 `0`–`6` 范围内的整数。 |
| `ERR_SECURESTORE_VALUE_TOO_LARGE` | 值的 UTF-8 字节长度 + 1 字节编码头超出 HarmonyOS AssetStore 的 1024 字节上限。 |
| `ERR_SECURESTORE_ASYNC_REQUIRED` | 在同步接口 `setItem` / `getItem` 中传入 `requireAuthentication: true`，或尝试使用 `getItem` 读取受生物识别保护的条目。 |
| `ERR_SECURESTORE_PERMISSION_DENIED` | 缺少生物识别或 AssetStore 权限（如 `ohos.permission.ACCESS_BIOMETRIC`）。 |
| `ERR_SECURESTORE_AUTH_UNAVAILABLE` | 设备未录入满足 `ATL3` 等级的人脸或指纹生物特征，无法完成受保护项的认证。 |
| `ERR_SECURESTORE_AUTH_CANCELED` | 用户取消了生物识别认证，或模块销毁时中止了正在进行的认证会话。 |
| `ERR_SECURESTORE_AUTH_TIMEOUT` | 生物识别认证超时。 |
| `ERR_SECURESTORE_AUTH_LOCKED` | 生物识别认证因多次失败已被系统锁定。 |
| `ERR_SECURESTORE_AUTH_PIN_EXPIRED` | 设备锁屏密码已过期。 |
| `ERR_SECURESTORE_AUTH_FAILED` | 生物识别认证失败、无法启动认证实例或认证成功但未返回有效 `AUTH_TOKEN`。 |
| `ERR_SECURESTORE_BUSY` | 存在并发中的生物识别认证请求，或 AssetStore `preQuery` 缓存数量超限。 |
| `ERR_SECURESTORE_ACCESS_DENIED` | 访问资产被拒绝或未通过所需认证。 |
| `ERR_SECURESTORE_STATUS_MISMATCH` | 设备锁屏状态或锁屏密码设置不满足资产访问要求（如未设置密码时写入 `WHEN_PASSCODE_SET_THIS_DEVICE_ONLY`）。 |
| `ERR_SECURESTORE_UNAVAILABLE` | 系统 AssetStore 服务不可用。 |
| `ERR_SECURESTORE_CORRUPTED` | AssetStore 存储数据损坏。 |
| `ERR_SECURESTORE_INVALID_ARGUMENT` | AssetStore 参数校验失败。 |
| `ERR_SECURESTORE_READ_FAILED` / `ERR_SECURESTORE_WRITE_FAILED` / `ERR_SECURESTORE_DELETE_FAILED` | 其他未细分映射的 AssetStore 读/写/删操作失败。 |

### Permissions

| 权限名 | 说明 | 配置方式 |
| --- | --- | --- |
| `ohos.permission.ACCESS_BIOMETRIC` | 调用 `@kit.UserAuthenticationKit` 进行人脸/指纹可用性检测与身份认证所需权限。 | 本包 HAR 的 `module.json5` 已声明，且 `app.plugin.js` 会在 `expo prebuild -p harmony` 时自动注入到应用 `entry/src/main/module.json5`。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
