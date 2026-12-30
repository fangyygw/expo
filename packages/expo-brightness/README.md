# @expo-rnoh/expo-brightness

[**GitCode 仓库**](https://gitcode.com/fangyygw/expo-rnoh/tree/rnoh/expo-57/packages/expo-brightness) | [官方文档](https://docs.expo.dev/versions/v57.0.0/sdk/brightness/)

为 HarmonyOS 上的 React Native / Expo 应用提供 `expo-brightness` 的 HarmonyOS 伴生实现（原生 HAR 模块与 JS 差异层），基于 HarmonyOS `@kit.ArkUI`（`window`）、`@kit.BasicServicesKit`（`settings`）与 `@kit.AbilityKit`（`abilityAccessCtrl`）提供应用窗口亮度调节及系统亮度查询/设置能力，与官方 `expo-brightness` 配套使用。

## 安装与使用

本包适配 **Expo SDK 57**（配对上游 `expo-brightness@57.0.2`，当前伴生包版本 `57.0.2-oh.5`）。运行前请确保应用使用的 HarmonyOS SDK 至少为 **API 21（HarmonyOS 6.0.1）**。

> **伴生包自动同步说明**：在基于 `@expo-rnoh/expo` 的项目中，业务代码**无需手动安装或导入本伴生包**。按上游方式安装官方包即可，Expo CLI 会在 `expo install`、`expo prebuild -p harmony`、`expo run:harmony` 或 `expo start` 时，自动从 `@expo-rnoh/expo` 内置归档同步匹配版本的 `@expo-rnoh/*` 伴生包至 `.expo/node_modules/` 并维护 `harmony-lock.json`。

```bash
npx expo install expo-brightness
```

代码导入方式与上游 Expo 完全一致：

```ts
import * as Brightness from 'expo-brightness';
```

本伴生包不包含 HarmonyOS 专属 Config Plugin（上游 `expo-brightness` 插件仅向 Android 注入 `WRITE_SETTINGS`，不会向 HarmonyOS `module.json5` 注入系统级权限 `ohos.permission.MANAGE_SETTINGS`）。

> **系统权限说明**：调节当前应用窗口亮度（`setBrightnessAsync`、`restoreSystemBrightnessAsync` 等）及只读查询系统亮度与模式（`getSystemBrightnessAsync`、`getSystemBrightnessModeAsync`）**无需任何权限**；但修改全局系统亮度或自动亮度模式（`setSystemBrightnessAsync`、`setSystemBrightnessModeAsync`）需要系统级权限 `ohos.permission.MANAGE_SETTINGS`，普通第三方 HarmonyOS 应用无法动态申请该权限。

## API 对照表

原生层注册模块 `BrightnessModule`（原生模块名 `ExpoBrightness`）；JS 差异层位于 `overlay/src/Brightness.ts`（已对 `Platform.OS === 'harmony'` 开启系统亮度相关接口转发）。

### Methods

| API | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `isAvailableAsync` | `() => Promise<boolean>` | 支持。检测原生模块是否存在 `getBrightnessAsync`，HarmonyOS 上返回 `true`。 |
| `getBrightnessAsync` | `() => Promise<number>` | 支持。调用 `window.getLastWindow(ability).getWindowProperties().brightness` 读取当前窗口亮度（`0..1`）；若返回负值（表示未覆盖，正跟随系统亮度），自动回退读取系统亮度（`settings.display.SCREEN_BRIGHTNESS_STATUS` 归一化至 `[0, 1]`）。 |
| `setBrightnessAsync` | `(brightnessValue: number) => Promise<void>` | 支持。JS 侧将参数钳制到 `[0, 1]`（传入 `NaN` 抛 `TypeError`），原生通过 `window.getLastWindow(ability).setWindowBrightness(value)` 设置当前应用窗口亮度，不影响系统全局设置。 |
| `restoreSystemBrightnessAsync` | `() => Promise<void>` | 支持。原生调用 `host.setWindowBrightness(-1)`，重置当前窗口以恢复跟随系统亮度。 |
| `isUsingSystemBrightnessAsync` | `() => Promise<boolean>` | 支持。当 `host.getWindowProperties().brightness < 0` 时返回 `true`，否则返回 `false`。 |
| `getSystemBrightnessAsync` | `() => Promise<number>` | 支持。通过 `settings.getValue(ability, settings.display.SCREEN_BRIGHTNESS_STATUS)` 读取系统亮度（`0..255`）并除以 `255` 归一化至 `[0, 1]`；值缺失或非法时抛出 `ERR_BRIGHTNESS_SYSTEM`。 |
| `setSystemBrightnessAsync` | `(brightnessValue: number) => Promise<void>` | 受系统权限限制。JS 侧钳制至 `[0, 1]`（`NaN` 抛 `TypeError`），原生换算为 `Math.round(value * 255)`，与上游行为一致先将 `settings.display.AUTO_SCREEN_BRIGHTNESS` 切为手动模式（`MANUAL_SCREEN_BRIGHTNESS_MODE`），再写入 `settings.display.SCREEN_BRIGHTNESS_STATUS`。写入前校验 `ohos.permission.MANAGE_SETTINGS`，未授权时抛出 `ERR_BRIGHTNESS_PERMISSION`（普通三方应用不可用）。 |
| `getSystemBrightnessModeAsync` | `() => Promise<BrightnessMode>` | 支持。读取 `settings.display.AUTO_SCREEN_BRIGHTNESS`，映射为 `BrightnessMode.AUTOMATIC`（`1`）或 `BrightnessMode.MANUAL`（`2`）；无法识别或异常时返回 `BrightnessMode.UNKNOWN`（`0`）。 |
| `setSystemBrightnessModeAsync` | `(brightnessMode: BrightnessMode) => Promise<void>` | 受系统权限限制。传入 `BrightnessMode.UNKNOWN` 时 JS 侧直接返回不做修改；传入 `AUTOMATIC` 或 `MANUAL` 时原生校验 `ohos.permission.MANAGE_SETTINGS` 后写入 `settings.display.AUTO_SCREEN_BRIGHTNESS`（未授权抛 `ERR_BRIGHTNESS_PERMISSION`，其他非法值抛 `ERR_BRIGHTNESS_MODE`）。 |
| `getPermissionsAsync` | `() => Promise<PermissionResponse>` | 支持。通过 `abilityAccessCtrl.createAtManager().checkAccessTokenSync(accessTokenId, 'ohos.permission.MANAGE_SETTINGS')` 查询当前应用是否拥有系统设置写入权限，返回 `{ status: 'granted' \| 'denied', granted: boolean, canAskAgain: false, expires: 'never' }`（普通三方应用固定为 `denied`）。 |
| `requestPermissionsAsync` | `() => Promise<PermissionResponse>` | 受系统权限限制。普通第三方 HarmonyOS 应用无法通过弹窗申请系统级权限 `ohos.permission.MANAGE_SETTINGS`，原生直接执行与 `getPermissionsAsync` 相同的状态检查并返回结果。 |

### Hooks

| Hook | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `usePermissions` | `(options?: PermissionHookOptions<object>) => [PermissionResponse \| null, () => Promise<PermissionResponse>, () => Promise<PermissionResponse>]` | 支持。基于 `getPermissionsAsync` 与 `requestPermissionsAsync` 构造的标准权限 Hook。 |

### Events

| API / 事件 | 签名 | HarmonyOS 行为与说明 |
| --- | --- | --- |
| `addBrightnessListener` | `(listener: (event: BrightnessEvent) => void) => EventSubscription` | 仅 iOS 触发。原生模块已声明 `Expo.brightnessDidChange` 事件以保证订阅与 `remove()` 调用不报错，但与 Android / Web 一致，HarmonyOS 上**不会主动派发该事件**。 |

### Enums & Types

| 名称 | 值 / 定义 | HarmonyOS 说明 |
| --- | --- | --- |
| `BrightnessMode` | `UNKNOWN = 0`, `AUTOMATIC = 1`, `MANUAL = 2` | 全部取值均支持。 |
| `BrightnessEvent` | `{ brightness: number }` | `addBrightnessListener` 回调事件类型（仅 iOS 触发）。 |
| `PermissionStatus` / `PermissionResponse` / `PermissionExpiration` / `PermissionHookOptions` | 重导出自 `expo` | 标准 Expo 权限类型。 |

### Error codes

| 错误码 | 触发条件 |
| --- | --- |
| `ERR_BRIGHTNESS_VALUE` | 原生收到的亮度值不是有限数字（`!Number.isFinite`）。 |
| `ERR_BRIGHTNESS_MODE` | `setSystemBrightnessModeAsync` 原生侧收到非 `1`/`2` 的非法模式值。 |
| `ERR_BRIGHTNESS_PERMISSION` | 未持有 `ohos.permission.MANAGE_SETTINGS` 权限时尝试修改系统亮度或亮度模式。 |
| `ERR_BRIGHTNESS_WRITE` | 调用 `settings.setValue` 失败或系统拒绝亮度写入。 |
| `ERR_BRIGHTNESS_SYSTEM` | 读取 `settings.display.SCREEN_BRIGHTNESS_STATUS` 失败、返回空值或非有效数字。 |
| `ERR_BRIGHTNESS` | 调用 `window.getLastWindow`、`getWindowProperties` 或 `setWindowBrightness` 失败。 |

### Permissions

| 权限名 | 说明 |
| --- | --- |
| `ohos.permission.MANAGE_SETTINGS` | 仅 `setSystemBrightnessAsync` 与 `setSystemBrightnessModeAsync` 写入全局系统设置时需要；该权限属于系统受限权限，普通第三方应用无法申请，请勿盲目写入普通应用的 `module.json5`。应用窗口级亮度控制与系统亮度只读查询无需任何权限。 |

## 版权信息

**expo-rnoh** 基于 [Expo SDK 57](https://github.com/expo/expo) 进行 HarmonyOS 适配，在 [MIT](../../LICENSE) 协议下开放源代码。

维护者与联系方式：fangzhen ([fyygw@126.com](mailto:fyygw@126.com))
