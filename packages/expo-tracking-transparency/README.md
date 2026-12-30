# @expo-rnoh/expo-tracking-transparency

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-tracking-transparency) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/tracking-transparency/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-tracking-transparency` 的 HarmonyOS 伴生实现（原生 HAR 模块、JS 差异层与 Config Plugin），基于 HarmonyOS `@kit.AdsKit`（OAID）与 `ohos.permission.APP_TRACKING_CONSENT` 运行时权限实现应用跟踪授权管理与广告标识符获取，与官方 `expo-tracking-transparency` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-tracking-transparency@57.0.2`，当前伴生包版本 `57.0.2-oh.4`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-tracking-transparency
```

代码导入方式与上游 Expo 完全一致：

```tsx
import {
  getAdvertisingId,
  getTrackingPermissionsAsync,
  requestTrackingPermissionsAsync,
  useTrackingPermissions,
  isAvailable,
  PermissionStatus,
} from 'expo-tracking-transparency';
```

### Config Plugin 配置（推荐，配置权限说明文案）

由于 HarmonyOS 的 `ohos.permission.APP_TRACKING_CONSENT` 为 `user_grant` 权限，必须在 `module.json5` 中声明权限且配套 `$string:expo_tracking_reason` 理由文案。请在 `app.json` / `app.config.js` 中配置插件：

```json
{
  "expo": {
    "plugins": [
      [
        "expo-tracking-transparency",
        {
          "userTrackingPermission": "允许 $(PRODUCT_NAME) 收集用于跟踪您或您设备的应用相关数据。"
        }
      ]
    ]
  }
}
```

执行 `expo prebuild -p harmony` 时，插件会向 `harmony/entry/src/main/module.json5` 写入 `ohos.permission.APP_TRACKING_CONSENT` 声明，并在 `harmony/entry/src/main/resources/base/element/string.json` 中写入 `expo_tracking_reason` 字符串资源；将 `userTrackingPermission` 设为 `false` 可跳过自动注入。

## API 对照表

原生层注册模块 `ExpoTrackingTransparency`（`TrackingTransparencyModule`），通过 `@kit.AdsKit` `identifier.getOAID()` 获取设备开放匿名设备标识符（OAID）。JS 差异层位于 `overlay/src/TrackingTransparency.ts`，将上游仅针对 `Platform.OS === 'ios'` 调用原生权限接口的分支扩展为同时支持 `'harmony'`。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `getAdvertisingId` | `() => string \| null` | 支持。同步返回当前缓存的 HarmonyOS **OAID**（开放匿名设备标识符）。原生模块会在 `OnCreate`、`OnAppEntersForeground` 以及调用 `getTrackingPermissionsAsync()` / `requestTrackingPermissionsAsync()` 时自动异步刷新 OAID 缓存。若设备不支持 `SystemCapability.Advertising.OAID`、用户未授予 `ohos.permission.APP_TRACKING_CONSENT`、系统返回全零 UUID（`00000000-0000-0000-0000-000000000000`）或获取失败，均返回 `null`。建议先 `await requestTrackingPermissionsAsync()` 或 `await getTrackingPermissionsAsync()` 后再读取。 |
| `requestTrackingPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。通过 `ExpoPermissions.request(['ohos.permission.APP_TRACKING_CONSENT'])` 弹出系统授权弹窗；授权通过且支持 OAID 能力时立即拉取并刷新缓存的 OAID，拒绝时清空缓存，返回标准 `PermissionResponse`。若原生方法不可用则抛出 `UnavailabilityError`。 |
| `getTrackingPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。通过 `ExpoPermissions.check('ohos.permission.APP_TRACKING_CONSENT')` 检查当前跟踪授权状态，同时刷新或清空内部 OAID 缓存，返回标准 `PermissionResponse`。若原生方法不可用则抛出 `UnavailabilityError`。 |
| `isAvailable` | `() => boolean` | 支持。返回 `Boolean(ExpoTrackingTransparency)`，原生模块加载成功时为 `true`。 |

### Hooks

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `useTrackingPermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | 支持。由 `createPermissionHook` 封装 `getTrackingPermissionsAsync` 与 `requestTrackingPermissionsAsync`，返回 `[status, requestPermission, getPermission]`。 |

### Enums & Types

以下枚举与类型由上游从 `expo` 透传导出：

| 名称 | 说明 |
| --- | --- |
| `PermissionStatus` | 权限状态枚举（`GRANTED`、`UNDETERMINED`、`DENIED`）。 |
| `PermissionResponse` | 权限检查/请求返回结构（包含 `status`、`granted`、`canAskAgain`、`expires`）。 |
| `PermissionExpiration` | 权限过期时间类型（`'never' \| number`）。 |
| `PermissionHookOptions` | `useTrackingPermissions` Hook 配置项（如 `{ get?: boolean; request?: boolean }`）。 |

### Config Plugin

| 配置项 | 类型 | 说明与 HarmonyOS 行为 |
| --- | --- | --- |
| `userTrackingPermission` | `string \| false` | 可选。配置 `ohos.permission.APP_TRACKING_CONSENT` 的用户授权说明文本，自动写入 `entry/src/main/resources/base/element/string.json` 的 `expo_tracking_reason` 键（支持 `$(PRODUCT_NAME)` 替换为 `config.name \|\| 'App'`）；省略时使用默认英文文案 `'Allow $(PRODUCT_NAME) to collect app-related data that can be used for tracking you or your device.'`；设为 `false` 时跳过权限与字符串资源注入。 |

### Permissions

| 权限名称 | 用途 | 声明方式 |
| --- | --- | --- |
| `ohos.permission.APP_TRACKING_CONSENT` | 请求用户跟踪授权并读取设备 OAID（`@kit.AdsKit` `identifier.getOAID()`）。 | 已在 `expo-module.config.json` 与 `harmony/library/src/main/module.json5` 中声明（引用 `$string:expo_tracking_reason`），需通过 Config Plugin（或手动在宿主 `string.json` 中添加 `expo_tracking_reason`）提供权限说明文案。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
